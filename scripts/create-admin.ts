import { loadEnvConfig } from "@next/env";
import { betterAuth } from "better-auth";
import { hashPassword } from "better-auth/crypto";
import { Pool } from "pg";
import { createAuthOptions } from "../lib/auth-config";

function promptPassword(prompt = "Admin password (minimum 12 characters): "): Promise<string> {
  if (!process.stdin.isTTY || !process.stdin.setRawMode) {
    throw new Error("Run this command in an interactive terminal to enter the admin password securely.");
  }

  process.stdout.write(prompt);
  process.stdin.setRawMode(true);
  process.stdin.resume();
  let password = "";

  return new Promise<string>((resolve, reject) => {
    const cleanup = () => {
      process.stdin.removeListener("data", onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
    };
    const onData = (chunk: Buffer) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          cleanup();
          reject(new Error("Password entry cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          cleanup();
          resolve(password);
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = password.slice(0, -1);
          continue;
        }
        password += character;
      }
    };
    process.stdin.on("data", onData);
  });
}

async function main() {
  loadEnvConfig(process.cwd());

  const email = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();
  if (!process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET || !email) {
    throw new Error("Set DATABASE_URL, BETTER_AUTH_SECRET, and ADMIN_LOGIN_EMAIL in .env.local first.");
  }

  const password = await promptPassword();
  if (password.length < 12 || password.length > 128) {
    throw new Error("The admin password must be between 12 and 128 characters.");
  }
  const reset = process.argv.includes("--reset");
  if (reset && password !== await promptPassword("Confirm admin password: ")) {
    throw new Error("Passwords do not match.");
  }

  const database = new Pool({ connectionString: process.env.DATABASE_URL });
  const bootstrapAuth = betterAuth(createAuthOptions(database, true, false));
  try {
    if (reset) {
      const client = await database.connect();
      try {
        await client.query("BEGIN");
        const users = await client.query<{ id: string }>('SELECT id FROM "user" WHERE lower(email) = $1 FOR UPDATE', [email]);
        if (users.rows.length > 1) throw new Error("More than one account matches the configured admin email.");
        if (users.rows.length === 1) {
          const userId = users.rows[0].id;
          const accounts = await client.query<{ id: string }>('SELECT id FROM account WHERE "userId" = $1 AND "providerId" = $2 FOR UPDATE', [userId, "credential"]);
          if (accounts.rows.length !== 1) throw new Error("The admin must have exactly one password account.");
          await client.query('UPDATE account SET password = $1, "updatedAt" = now() WHERE id = $2', [await hashPassword(password), accounts.rows[0].id]);
          await client.query('DELETE FROM "session" WHERE "userId" = $1', [userId]);
          await client.query("COMMIT");
          console.log(`Administrator password reset for ${email}. Previous sessions were revoked.`);
          return;
        }
        const existingUsers = await client.query('SELECT 1 FROM "user" LIMIT 1');
        if (existingUsers.rowCount) throw new Error("No account matches ADMIN_LOGIN_EMAIL; existing accounts were not changed.");
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
    const { rows } = await database.query<{ count: string }>('SELECT count(*)::text AS count FROM "user"');
    if (Number(rows[0]?.count ?? 0) > 0) {
      throw new Error("An account already exists. Initial-admin setup only runs on an empty auth database.");
    }

    await bootstrapAuth.api.signUpEmail({ body: { name: "Rendez-Vous Admin", email, password } });
    console.log(`Administrator account created for ${email}. Public sign-up remains disabled in the application.`);
  } finally {
    await database.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});