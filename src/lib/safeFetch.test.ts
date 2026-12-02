import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { decodeBody, fetchPublicPage, isPublicIPv4 } from "./safeFetch.ts";

test("private addresses are blocked", async () => {
  for (const ip of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "192.168.0.1", "172.20.0.1", "0.0.0.0"]) assert.equal(isPublicIPv4(ip), false);
  assert.equal(isPublicIPv4("8.8.8.8"), true);
  for (const link of ["https://127.0.0.1/", "https://[::1]/", "https://0x7f000001/", "https://localhost/", "http://example.com/"])
    await assert.rejects(fetchPublicPage(link));
});

test("compressed pages are read, with a size limit", async () => {
  assert.equal(await decodeBody(gzipSync("hello"), "gzip"), "hello");
  assert.equal(await decodeBody(Buffer.from("plain")), "plain");
  await assert.rejects(decodeBody(gzipSync(Buffer.alloc(4_000_000)), "gzip"));
});
