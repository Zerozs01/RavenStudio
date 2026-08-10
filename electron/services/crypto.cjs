/** @format */

const crypto = require("crypto");

const ALGORITHM = "aes-256-cbc";

class SecurityService {
  constructor() {
    // 32 bytes key derivation for AES-256
    this.secretKey = crypto.scryptSync("ravens-sovereign-key-v9", "salt", 32);
  }

  encrypt(data) {
    try {
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv(ALGORITHM, this.secretKey, iv);
      const textToEncrypt = typeof data === "string" ? data : JSON.stringify(data);
      let encrypted = cipher.update(textToEncrypt, "utf8");
      encrypted = Buffer.concat([encrypted, cipher.final()]);
      return {
        iv: iv.toString("hex"),
        content: encrypted.toString("hex"),
      };
    } catch (err) {
      console.error("[SecurityService] Encryption error:", err);
      throw err;
    }
  }

  decrypt(hash) {
    if (!hash || !hash.iv || !hash.content) {
      throw new Error("[SecurityService] Invalid hash object provided for decryption");
    }
    try {
      const iv = Buffer.from(hash.iv, "hex");
      const encryptedText = Buffer.from(hash.content, "hex");
      const decipher = crypto.createDecipheriv(ALGORITHM, this.secretKey, iv);
      let decrypted = decipher.update(encryptedText);
      decrypted = Buffer.concat([decrypted, decipher.final()]);
      const decryptedString = decrypted.toString("utf8");
      try {
        return JSON.parse(decryptedString);
      } catch {
        return decryptedString;
      }
    } catch (err) {
      console.error("[SecurityService] Decryption error:", err);
      throw err;
    }
  }
}

module.exports = new SecurityService();
