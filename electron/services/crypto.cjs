/** @format */

const crypto = require("crypto");

// Default algorithm
const ALGORITHM = "aes-256-cmc"; // Using standard AES
// NOTE: For production, we should derive a key from a user password using PBKDF2
// For this v9.0 prototype, we'll use a fixed machine-local key or a generated one.

class SecurityService {
  constructor() {
    // 32 bytes for AES-256
    this.secretKey = crypto.scryptSync("ravens-sovereign-key-v9", "salt", 32);
    this.iv = crypto.randomBytes(16); // Initialization vector
  }

  encrypt(text) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", this.secretKey, iv);
    let encrypted = cipher.update(JSON.stringify(text));
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return {
      iv: iv.toString("hex"),
      content: encrypted.toString("hex"),
    };
  }

  decrypt(hash) {
    const iv = Buffer.from(hash.iv, "hex");
    const encryptedText = Buffer.from(hash.content, "hex");
    const decipher = crypto.createDecipheriv("aes-256-cbc", this.secretKey, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return JSON.parse(decrypted.toString());
  }
}

module.exports = new SecurityService();
