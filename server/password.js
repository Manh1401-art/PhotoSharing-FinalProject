import { randomBytes, pbkdf2, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(pbkdf2);
export async function hashPassword(
  password,
  salt = randomBytes(16).toString("hex"),
) {
  const digest = await derive(password, salt, 600000, 32, "sha256");
  return salt + "." + digest.toString("hex");
}
export async function matches(password, saved) {
  if (!saved || !/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(saved)) return false;
  const candidate = await hashPassword(password, saved.split(".")[0]);
  return timingSafeEqual(Buffer.from(candidate), Buffer.from(saved));
}
