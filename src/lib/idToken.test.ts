import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { verifyIdToken } from "./idToken.ts";

const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const other = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey;
const keys = async () => [{ ...publicKey.export({ format: "jwk" }), kid: "k1" }];
const now = Math.floor(Date.now() / 1000);
const good = { aud: "p", iss: "https://securetoken.google.com/p", sub: "u1", iat: now - 10, exp: now + 1000, email_verified: true };
const b64 = (x: object) => Buffer.from(JSON.stringify(x)).toString("base64url");
const make = (claims: object, header: object = { alg: "RS256", kid: "k1" }, key = privateKey) => {
  const body = `${b64(header)}.${b64(claims)}`;
  return `${body}.${sign("RSA-SHA256", Buffer.from(body), key).toString("base64url")}`;
};

test("accepts a valid token", async () => assert.equal(await verifyIdToken(make(good), "p", { keys }), "u1"));
test("rejects forged, expired, unsigned and wrong-project tokens", async () => {
  for (const t of [make(good, undefined, other), make({ ...good, exp: now - 1 }), make({ ...good, aud: "q" }), make({ ...good, iss: "x" }), make({ ...good, email_verified: false }), make({ ...good, sub: "a/b" }),
    make(good, { alg: "none" }), make(good, { alg: "HS256", kid: "k1" }), make(good, { alg: "RS256", kid: "zz" }), `${b64({ alg: "none" })}.${b64(good)}.`, "", "a.b.c"])
    assert.equal(await verifyIdToken(t, "p", { keys }), null);
  assert.equal(await verifyIdToken(make(good), "", { keys }), null);
});
