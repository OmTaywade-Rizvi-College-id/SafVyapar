import crypto from "crypto";
import { cookies } from "next/headers";

const sign = (v) => crypto.createHmac("sha256", process.env.AUTH_SECRET || "dev-secret").update(v).digest("hex");

export function makeToken() {
  const exp = String(Date.now() + 30 * 24 * 3600 * 1000);
  return exp + "." + sign(exp);
}

export function isOwner() {
  const c = cookies().get("sv_auth")?.value;
  if (!c) return false;
  const [exp, sig] = c.split(".");
  if (!exp || !sig) return false;
  const good = Buffer.from(sign(exp));
  const got = Buffer.from(sig);
  return good.length === got.length && crypto.timingSafeEqual(good, got) && Number(exp) > Date.now();
}
