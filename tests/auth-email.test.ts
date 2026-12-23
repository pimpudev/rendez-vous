import assert from "node:assert/strict";
import { test } from "node:test";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import type { Pool } from "pg";
import { createAuthOptions } from "../lib/auth-config";
import { isEmailConfigured, sendTransactionalEmail } from "../lib/transactional-email";
import { buildReservationConfirmationEmail } from "../lib/reservation-confirmation-email";

test("reservation confirmation explains the request status in French and English", () => {
  const confirmation = buildReservationConfirmationEmail({
    firstName: "Sam <script>",
    offer: "BlaBlaBla",
    frenchLevel: "B1",
    format: "Groupe",
    minimumPeople: 4,
    offerDetails: "Disponibilités : lundi 10:00–11:00",
    registrationType: 3,
  });

  assert.match(confirmation.subject, /Confirmation/);
  assert.match(confirmation.text, /Nous avons bien reçu votre demande/);
  assert.match(confirmation.text, /Votre groupe ouvre dès 4 inscrits/);
  assert.match(confirmation.text, /We've received your request/);
  assert.match(confirmation.html, /&lt;script&gt;/);
  assert.doesNotMatch(confirmation.html, /<script>/);
});

test("account emails use the configured transport and preserve reset links", async (context) => {
  const previousKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.RESEND_FROM_EMAIL;
  context.after(() => {
    if (previousKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousKey;
    if (previousFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
    else process.env.RESEND_FROM_EMAIL = previousFrom;
  });
  delete process.env.RESEND_API_KEY;
  process.env.RESEND_FROM_EMAIL = "Rendez-Vous <test@example.invalid>";
  assert.equal(isEmailConfigured(), false);
  await assert.rejects(sendTransactionalEmail({ to: "student@example.invalid", subject: "test", text: "test", html: "test" }));

  process.env.RESEND_API_KEY = "test-key";
  assert.equal(isEmailConfigured(), true);
  const messages: Array<{ to: string[]; subject: string; text: string; html: string }> = [];
  context.mock.method(globalThis, "fetch", async (_url: string | URL | Request, init?: RequestInit) => {
    messages.push(JSON.parse(String(init?.body)));
    return new Response(null, { status: 200 });
  });

  const options = createAuthOptions({} as Pool, true, false);
  const user = { email: "student@example.invalid" };
  await options.databaseHooks.user.create.after(user, { path: "/sign-up/email" });
  await options.databaseHooks.user.create.after(user, { path: "/other" });
  assert.equal(messages.length, 1);
  assert.deepEqual(messages[0].to, [user.email]);
  assert.match(messages[0].text, /Bienvenue/);
  assert.match(messages[0].text, /Welcome/);

  const url = "https://example.invalid/api/auth/reset-password/token?callbackURL=%2Fcompte%2Freinitialiser&other=1";
  await options.emailAndPassword.sendResetPassword({ user, url });
  assert.equal(messages.length, 2);
  assert.ok(messages[1].text.includes(url));
  assert.ok(messages[1].html.includes("&amp;other=1"));
  assert.match(messages[1].text, /1 heure/);
  assert.match(messages[1].text, /1 hour/);
});

test("signup and password reset work through Better Auth", async (context) => {
  const previousKey = process.env.RESEND_API_KEY;
  const previousFrom = process.env.RESEND_FROM_EMAIL;
  context.after(() => {
    if (previousKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = previousKey;
    if (previousFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
    else process.env.RESEND_FROM_EMAIL = previousFrom;
  });
  process.env.RESEND_API_KEY = "test-key";
  process.env.RESEND_FROM_EMAIL = "Rendez-Vous <test@example.invalid>";
  const messages: Array<{ subject: string; text: string }> = [];
  context.mock.method(globalThis, "fetch", async (_url: string | URL | Request, init?: RequestInit) => {
    messages.push(JSON.parse(String(init?.body)));
    return new Response(null, { status: 200 });
  });
  const options = createAuthOptions({} as Pool, true, false);
  const auth = betterAuth({
    ...options,
    database: memoryAdapter({ user: [], account: [], session: [], verification: [], auth_rate_limits: [] }),
  });
  const email = "student@example.invalid";
  const password = "Initial-password-2026!";
  await auth.api.signUpEmail({ body: { name: "Test", email, password } });
  assert.equal(messages.length, 1);
  assert.match(messages[0].subject, /Bienvenue/);
  await auth.api.requestPasswordReset({ body: { email, redirectTo: "/compte/reinitialiser" } });
  assert.equal(messages.length, 2);
  const resetLink = messages[1].text.match(/https?:\/\/[^\s]+/)?.[0];
  assert.ok(resetLink);
  const callback = await auth.handler(new Request(resetLink));
  assert.equal(callback.status, 302);
  const redirected = new URL(callback.headers.get("location")!);
  assert.equal(redirected.pathname, "/compte/reinitialiser");
  const token = redirected.searchParams.get("token");
  assert.ok(token);
  const newPassword = "New-password-2026!";
  await auth.api.resetPassword({ body: { newPassword, token } });
  await assert.rejects(auth.api.resetPassword({ body: { newPassword, token } }));
  await assert.rejects(auth.api.signInEmail({ body: { email, password } }));
  const session = await auth.api.signInEmail({ body: { email, password: newPassword } });
  assert.equal(session.user.email, email);
});