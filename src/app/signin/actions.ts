"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { db } from "@/lib/server/db";
import { hashPassword } from "@/lib/server/password";
import { registerSchema } from "@/lib/auth/schemas";

export type RegisterState = { error?: string; fieldErrors?: Record<string, string[] | undefined> };

/** Creates an email/password account. The password is hashed with bcrypt before it touches the database. */
export async function register(_prev: RegisterState, form: FormData): Promise<RegisterState> {
  const parsed = registerSchema.safeParse({
    name: form.get("name") || undefined,
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { fieldErrors: parsed.error.flatten().fieldErrors };

  const { name, email, password } = parsed.data;
  const prisma = db();
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return { error: "An account with that email already exists. Sign in instead." };

  await prisma.user.create({ data: { name: name || null, email, passwordHash: await hashPassword(password) } });

  try {
    await signIn("credentials", { email, password, redirectTo: "/account" });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Account created, but signing in failed. Try signing in." };
    throw e; // the redirect after a successful sign-in is thrown on purpose
  }
  return {};
}
