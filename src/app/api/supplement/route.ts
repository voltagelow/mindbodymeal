import { rateLimited } from "@/lib/ai";
import { fetchPublicPage } from "@/lib/safeFetch";
import { parseProductUrl, readDirections } from "@/lib/supplements";

const STORE = "https://wellbeingnutrition.com";
const ENTITIES: Record<string, string> = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&nbsp;": " ", "&lt;": "<", "&gt;": ">" };
const decode = (s: string) => s.replace(/&(?:amp|quot|#39|nbsp|lt|gt);/g, (e) => ENTITIES[e]);
const clean = (s: string) => decode(s.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** Looks up a product by name, or reads the directions on a product page. Nothing is stored or logged. */
export async function POST(req: Request) {
  const { name, url } = await req.json().catch(() => ({}));
  if (rateLimited(req, 60)) return Response.json({ error: "Too many lookups. Try again later, or fill it in by hand." }, { status: 429 });
  try {
    if (url !== undefined) {
      const link = parseProductUrl(url);
      if (!link) return Response.json({ error: "Enter a full link that starts with https://" }, { status: 400 });
      const html = await fetchPublicPage(link.href);
      const title = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)/i)?.[1] ?? html.match(/<title[^>]*>([^<]+)/i)?.[1] ?? "";
      return Response.json({ name: clean(title).split("|")[0].trim().slice(0, 60), url: link.href, label: readDirections(clean(html)) });
    }
    if (typeof name !== "string" || !name.trim() || name.length > 60)
      return Response.json({ error: "Enter a supplement name." }, { status: 400 });
    const query = name.replace(/\b(from|by)?\s*well\s?being\s*nutrition\b/gi, " ").trim() || name;
    const data = JSON.parse(await fetchPublicPage(`${STORE}/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=5`));
    const found: { title?: unknown; url?: unknown }[] = data?.resources?.results?.products ?? [];
    const products = found.flatMap((p) => typeof p.title === "string" && typeof p.url === "string" && p.url.startsWith("/products/")
      ? [{ title: p.title.slice(0, 120), url: STORE + p.url.split("?")[0] }] : []);
    return Response.json({ products: products.slice(0, 5) });
  } catch {
    return Response.json({ error: "We couldn't read that page. You can fill it in by hand from the label." }, { status: 502 });
  }
}
