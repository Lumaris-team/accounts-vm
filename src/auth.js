import { randomInt } from "node:crypto";
import { createCrypto } from "./crypto.js";

const ID_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const makeId = () => Array.from({ length: 20 }, () => ID_ALPHABET[randomInt(ID_ALPHABET.length)]).join("");
const normalize = (value) => value.trim().toLocaleLowerCase("en-US");

export const createAuthService = (pool, appConfig) => {
  const crypto = createCrypto(appConfig.masterKey);

  const signUp = async ({ username, email, password }) => {
    const usernameNormalized = normalize(username);
    const emailNormalized = normalize(email);
    const passwordHash = await crypto.hashPassword(password);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      const id = makeId();
      try {
        const result = await pool.query(
          `INSERT INTO accounts
            (public_id, username_ciphertext, email_ciphertext, password_hash,
             username_index, email_index)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING public_id`,
          [
            crypto.encrypt(id),
            crypto.encrypt(username.trim()),
            crypto.encrypt(email.trim()),
            passwordHash,
            crypto.blindIndex(usernameNormalized),
            crypto.blindIndex(emailNormalized),
          ],
        );
        return { id: crypto.decrypt(result.rows[0].public_id) };
      } catch (error) {
        if (error.code === "23505" && error.constraint === "accounts_public_id_key") continue;
        if (error.code === "23505") throw new Error("ACCOUNT_ALREADY_EXISTS");
        throw error;
      }
    }
    throw new Error("Could not generate a unique account id");
  };

  const signIn = async ({ identifier, password }) => {
    const index = crypto.blindIndex(normalize(identifier));
    const result = await pool.query(
      `SELECT public_id, password_hash
       FROM accounts
       WHERE username_index = $1 OR email_index = $1
       LIMIT 1`,
      [index],
    );
    const account = result.rows[0];
    if (!account || !(await crypto.verifyPassword(password, account.password_hash))) {
      throw new Error("INVALID_CREDENTIALS");
    }
    return { id: crypto.decrypt(account.public_id) };
  };

  return { signUp, signIn };
};
