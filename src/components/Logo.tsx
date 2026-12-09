import Link from "next/link";
import { Icon } from "./Icon";

export function Logo({ href = "/", small = false }: { href?: string; small?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
      <span className={`inline-flex items-center justify-center rounded-md bg-brand-600 text-on-brand ${small ? "h-8 w-8" : "h-9 w-9"}`}>
        <Icon name="leaf" className={small ? "h-4 w-4" : "h-5 w-5"} />
      </span>
      <span className={`font-display font-semibold ${small ? "text-base" : "text-xl"}`}>MindBodyMeal</span>
    </Link>
  );
}
