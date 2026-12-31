import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
  randomBytes,
} from "node:crypto";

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

  return { encrypt, decrypt, blindIndex };
};
