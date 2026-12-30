import { createCrypto } from "./crypto.ts";

const normalize = (value) => value.trim().toLocaleLowerCase("en-US");
const FALLBACK_PARTS = [
  "lumen", "nova", "orion", "pixel", "atlas", "nimbus", "echo", "solis",
  "aster", "cobalt", "vesta", "lyra",
];
const FALLBACK_SUFFIXES = ["bleu", "clair", "rapide", "calme", "libre", "serein"];

// Same unknown address, same decoy: a name that changed on every call would
// reveal that the account does not exist. The keyed digest is not predictable.
const fallbackUsername = (digest) => {
  const at = (offset) => Number.parseInt(digest.slice(offset, offset + 8), 16);
  return `${FALLBACK_PARTS[at(0) % FALLBACK_PARTS.length]}-${FALLBACK_SUFFIXES[at(8) % FALLBACK_SUFFIXES.length]}-${100 + (at(16) % 900)}`;
};

export const createAuthService = (pool, appConfig) => {
  const crypto = createCrypto(appConfig.masterKey);

  const signUp = async ({ username, email }) => {
    const usernameNormalized = normalize(username);
    const emailNormalized = normalize(email);

    try {
      const result = await pool.query(
        `INSERT INTO accounts
          (username_ciphertext, email_ciphertext, username_index, email_index)
         VALUES ($1, $2, $3, $4)
         RETURNING username_ciphertext`,
        [
          crypto.encrypt(username.trim()),
          crypto.encrypt(email.trim()),
          crypto.blindIndex(usernameNormalized),
          crypto.blindIndex(emailNormalized),
        ],
      );
      return { username: crypto.decrypt(result.rows[0].username_ciphertext) };
    } catch (error) {
      if (error.code === "23505") throw new Error("ACCOUNT_ALREADY_EXISTS");
      throw error;
    }
  };

  const signIn = async ({ email }) => {
    const index = crypto.blindIndex(normalize(email));
    const result = await pool.query(
      `SELECT username_ciphertext
       FROM accounts
       WHERE email_index = $1
       LIMIT 1`,
      [index],
    );
    const account = result.rows[0];
    if (!account) {
      return { username: fallbackUsername(crypto.blindIndex(`decoy:${index}`)) };
    }
    return { username: crypto.decrypt(account.username_ciphertext) };
  };

  return { signUp, signIn };
};
