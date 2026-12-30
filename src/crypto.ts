import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";

const scrypt = (password, salt, keylen, options = {}): Promise<Buffer> =>
  new Promise((resolve, reject) =>
    scryptCallback(password, salt, keylen, options, (err, derived) =>
      err ? reject(err) : resolve(Buffer.from(derived as Uint8Array)),
    ),
  );
const textEncoder = new TextEncoder();
export const createCrypto = (masterKeyBase64) => {
  const masterKey = Buffer.from(masterKeyBase64, "base64");
  const encryptionKey = Buffer.from(hkdfSync("sha256", masterKey, "", "accounts-vm encryption", 32));
  const indexKey = Buffer.from(hkdfSync("sha256", masterKey, "", "accounts-vm blind indexes", 32));

  const encrypt = (value) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv, { authTagLength: 16 });
    const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString("base64");
  };

  const decrypt = (encoded) => {
    const payload = Buffer.from(encoded, "base64");
    if (payload.length < 28) throw new Error("Invalid encrypted value");
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey, payload.subarray(0, 12), { authTagLength: 16 });
    decipher.setAuthTag(payload.subarray(12, 28));
    return Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]).toString("utf8");
  };

  const blindIndex = (value) =>
    createHmac("sha256", indexKey).update(textEncoder.encode(value)).digest("hex");

  const hashPassword = async (password) => {
    const salt = randomBytes(16);
    const derived = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 });
    return `scrypt$16384$8$1$${salt.toString("base64")}$${Buffer.from(derived).toString("base64")}`;
  };

  const verifyPassword = async (password, encoded) => {
    const [, n, r, p, saltEncoded, hashEncoded] = encoded.split("$");
    if (!n || !r || !p || !saltEncoded || !hashEncoded) return false;
    const expected = Buffer.from(hashEncoded, "base64");
    const actual = Buffer.from(
      await scrypt(password, Buffer.from(saltEncoded, "base64"), expected.length, {
        N: Number(n),
        r: Number(r),
        p: Number(p),
      }),
    );
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  };

  return { encrypt, decrypt, blindIndex, hashPassword, verifyPassword };
};
