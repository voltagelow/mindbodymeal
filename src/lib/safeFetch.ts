// Server-only: reads a public web page from a user-supplied link without reaching private networks.
import { lookup as dnsLookup } from "node:dns";
import https from "node:https";
import { BlockList, isIP } from "node:net";
import { promisify } from "node:util";
import { brotliDecompress, gunzip, inflate } from "node:zlib";
import { parseProductUrl } from "./supplements.ts";

const blocked = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3]] as const)
  blocked.addSubnet(net, bits, "ipv4");

export const isPublicIPv4 = (ip: string) => isIP(ip) === 4 && !blocked.check(ip, "ipv4");
const MAX_BYTES = 3_000_000;

/** Some stores compress pages even when not asked to. The size limit also applies after unpacking. */
export async function decodeBody(data: Buffer, encoding = ""): Promise<string> {
  const limit = { maxOutputLength: MAX_BYTES };
  if (/gzip/.test(encoding)) return (await promisify<Buffer, object, Buffer>(gunzip)(data, limit)).toString("utf8");
  if (/br/.test(encoding)) return (await promisify<Buffer, object, Buffer>(brotliDecompress)(data, limit)).toString("utf8");
  if (/deflate/.test(encoding)) return (await promisify<Buffer, object, Buffer>(inflate)(data, limit)).toString("utf8");
  return data.toString("utf8");
}

function get(url: URL): Promise<{ status: number; location?: string; body: string }> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      family: 4,
      signal: AbortSignal.timeout(10000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; label-reader)", Accept: "text/html,application/json" },
      // The address checked here is the one connected to, so DNS can't change in between.
      lookup: (host, opts, cb) => dnsLookup(host, { family: 4 }, (err, address) => {
        if (err) return cb(err, "", 4);
        if (!isPublicIPv4(address)) return cb(new Error("Blocked address"), "", 4);
        if (opts.all) (cb as unknown as (e: null, a: { address: string; family: number }[]) => void)(null, [{ address, family: 4 }]);
        else cb(null, address, 4);
      }),
    }, (res) => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400) { res.destroy(); return resolve({ status, location: res.headers.location, body: "" }); }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("data", (c: Buffer) => {
        size += c.length;
        if (size > MAX_BYTES) { req.destroy(new Error("Page too large")); return; }
        chunks.push(c);
      });
      res.on("end", () => decodeBody(Buffer.concat(chunks), res.headers["content-encoding"]).then((body) => resolve({ status, body }), reject));
      res.on("error", reject);
    });
    req.on("error", reject);
  });
}

export async function fetchPublicPage(link: string): Promise<string> {
  let url = parseProductUrl(link);
  for (let hop = 0; hop < 4; hop++) {
    if (!url || isIP(url.hostname.replace(/^\[|\]$/g, ""))) throw new Error("Blocked link");
    const res = await get(url);
    if (res.location) { url = parseProductUrl(new URL(res.location, url).href); continue; }
    if (res.status !== 200) throw new Error("Page unavailable");
    return res.body;
  }
  throw new Error("Too many redirects");
}
