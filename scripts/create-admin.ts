import { loadEnvConfig } from "@next/env";
import { betterAuth } from "better-auth";
import { Pool } from "pg";
import { createAuthOptions } from "../lib/auth-config";

function promptPassword(): Promise<string> {
  if (!process.stdin.isTTY || !process.stdin.setRawMode) {
    throw new Error("Run this command in an interactive terminal to enter the admin password securely.");
  }

  process.stdout.write("Admin password (minimum 12 characters): ");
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

  const database = new Pool({ connectionString: process.env.DATABASE_URL });
  const bootstrapAuth = betterAuth(createAuthOptions(database, true, false));
  try {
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