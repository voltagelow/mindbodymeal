import test from "node:test";
import assert from "node:assert/strict";
import { authErrorMessage, isValidEmail, missingFirebaseEnv, REQUIRED_FIREBASE_ENV } from "./authLogic.ts";

test("missingFirebaseEnv reports blank and absent vars", () => {
  assert.deepEqual(missingFirebaseEnv({}), [...REQUIRED_FIREBASE_ENV]);
  const full = Object.fromEntries(REQUIRED_FIREBASE_ENV.map((k) => [k, "x"]));
  assert.deepEqual(missingFirebaseEnv(full), []);
  assert.deepEqual(missingFirebaseEnv({ ...full, NEXT_PUBLIC_FIREBASE_API_KEY: "  " }), ["NEXT_PUBLIC_FIREBASE_API_KEY"]);
});

test("isValidEmail", () => {
  assert.ok(isValidEmail(" a@b.co "));
  assert.ok(!isValidEmail("nope"));
  assert.ok(!isValidEmail("a@b"));
});

test("authErrorMessage distinguishes expired, invalid and unknown", () => {
  assert.match(authErrorMessage("auth/expired-action-code"), /expired/);
  assert.match(authErrorMessage("auth/invalid-action-code"), /invalid or has already been used/);
  assert.match(authErrorMessage(undefined), /Something went wrong/);
});
