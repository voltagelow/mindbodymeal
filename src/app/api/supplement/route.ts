import { rateLimited } from "@/lib/ai";
import { fetchPublicPage } from "@/lib/safeFetch";
import { rank, readQuery } from "@/lib/supplementSearch";
import { readProteinLabel } from "@/lib/proteinLabel";
import { readStrength } from "@/lib/strengthLabel";
import { cleanProductUrl, isProtein, readDirections } from "@/lib/supplements";

const ENTITIES: Record<string, string> = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&lt;": "<", "&gt;": ">" };
const decode = (s: string) => s.replace(/&(?:amp|quot|#39|nbsp|lt|gt);/g, (e) => ENTITIES[e]);
const clean = (s: string) => decode(s.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** Looks up a product by name, or reads the directions on a product page. Nothing is stored or logged. */
export async function POST(req: Request) {
  const { name, url } = await req.json().catch(() => ({}));
  if (rateLimited(req, "supplement", 60)) return Response.json({ error: "Too many lookups. Try again later, or fill it in by hand." }, { status: 429 });
  try {
    if (url !== undefined) {
      const link = cleanProductUrl(url);
      if (!link) return Response.json({ error: "Enter a full link that starts with https://" }, { status: 400 });
      const html = await fetchPublicPage(link.href);
      if (/captcha|robot check|automated access/i.test(html.slice(0, 20000)) && html.length < 50000)
        return Response.json({ error: "This store doesn't let our app read its pages. Add it by hand, or paste the link from the brand's own website." }, { status: 422 });
      const title = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1] ?? html.match(/<title[^>]*>([^<]+)/i)?.[1] ?? "";
      const text = clean(html);
      const name = clean(title).split("|")[0].trim().slice(0, 60);
      const protein = isProtein({ name, timing: "unsure" }) ? readProteinLabel(text) : null;
      return Response.json({ name, url: link.href, label: readDirections(text), protein, strength: protein || isProtein({ name, timing: "unsure" }) ? null : readStrength(text, name) });
    }
    if (typeof name !== "string" || !name.trim() || name.length > 60)
      return Response.json({ error: "Enter a supplement name." }, { status: 400 });
    const { product, brands, unknownBrand } = readQuery(name);
    if (unknownBrand) return Response.json({ products: [], product, unknownBrand });
    const results = await Promise.allSettled(brands.map(async ({ name: brand, site }) => {
      const data = JSON.parse(await fetchPublicPage(`${site}/search/suggest.json?q=${encodeURIComponent(product)}&resources[type]=product&resources[limit]=6`));
      const found: { title?: unknown; url?: unknown }[] = data?.resources?.results?.products ?? [];
      return found.flatMap((p) => typeof p.title === "string" && typeof p.url === "string" && p.url.startsWith("/products/")
        ? [{ title: clean(p.title).slice(0, 120), brand, url: site + p.url.split("?")[0] }] : []);
    }));
    const found = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    if (results.every((r) => r.status === "rejected"))
      return Response.json({ error: "The brand sites couldn't be reached. Try again, or add it by hand." }, { status: 502 });
    return Response.json({ products: rank(product, found), product });
  } catch {
    return Response.json({ error: "We couldn't read that page. You can fill it in by hand from the label." }, { status: 502 });
  }
}
