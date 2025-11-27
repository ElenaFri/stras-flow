import crypto from "crypto";

const ALGO = "aes-256-gcm";

const KEY = process.env.EXPORT_SECRET_KEY || "12345678901234567890123456789012"; 
const IV_LENGTH = 16;

export const encrypt = (data: string) => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGO, Buffer.from(KEY), iv);

  let encrypted = cipher.update(data, "utf8", "base64");
  encrypted += cipher.final("base64");

  const tag = cipher.getAuthTag().toString("base64");

  return {
    encrypted,
    iv: iv.toString("base64"),
    tag,
  };
};

export const decrypt = (encrypted: string, iv: string, tag: string) => {
  const decipher = crypto.createDecipheriv(
    ALGO,
    Buffer.from(KEY),
    Buffer.from(iv, "base64")
  );

  decipher.setAuthTag(Buffer.from(tag, "base64"));

  let decrypted = decipher.update(encrypted, "base64", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
};
