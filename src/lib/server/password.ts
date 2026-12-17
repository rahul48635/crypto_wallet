import "server-only";
import bcrypt from "bcryptjs";

const COST = 12;

// Compared against when an email has no account, so a wrong email takes as long as a wrong password.
const DUMMY_HASH = "$2b$12$8e7Jpdc9QD6PMaBhi8m2/OqZrVdIl8vYCjpy8ADtusS8bygKddw8C";

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, COST);
}

export async function verifyPassword(password: string, hash: string | null | undefined): Promise<boolean> {
  const ok = await bcrypt.compare(password, hash ?? DUMMY_HASH);
  return ok && !!hash;
}
