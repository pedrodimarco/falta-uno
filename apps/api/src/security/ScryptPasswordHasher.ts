import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { PasswordHasher } from "../services/interfaces/PasswordHasher.ts";

// OWASP: scrypt N=2^17, r=8, p=1; contraseña y salt nunca se registran.
const PREFIX = "scrypt$131072$8$1";
const DUMMY = `${PREFIX}$${"00".repeat(16)}$${"00".repeat(64)}`;
function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}
export class ScryptPasswordHasher implements PasswordHasher {
  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await derive(password, salt);
    return `${PREFIX}$${salt.toString("hex")}$${key.toString("hex")}`;
  }
  async verify(password: string, hash: string | null): Promise<boolean> {
    const value = hash ?? DUMMY;
    if (!/^scrypt\$131072\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/.test(value))
      return false;
    const parts = value.split("$");
    const key = await derive(password, Buffer.from(parts[4], "hex"));
    return timingSafeEqual(key, Buffer.from(parts[5], "hex")) && hash !== null;
  }
}
