import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";

export async function resetDb(): Promise<void> {
  await db.passwordReset.deleteMany();
  await db.session.deleteMany();
  await db.invite.deleteMany();
  await db.membership.deleteMany();
  await db.team.deleteMany();
  await db.user.deleteMany();
}

export async function createUser(
  email: string,
  name: string,
  password = "demo1234",
): Promise<{ id: string; email: string }> {
  const passwordHash = await hashPassword(password);
  return db.user.create({ data: { email, name, passwordHash } });
}
