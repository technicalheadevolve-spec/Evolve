import { MDXRemote } from "next-mdx-remote/rsc";

/** A picture inside the text. Adds the base path, which plain Markdown pictures would miss. */
function Picture({ src, alt = "" }: React.ComponentProps<"img">) {
  const base =
    typeof src === "string" && src.startsWith("/") ? process.env.NEXT_PUBLIC_BASE_PATH : "";
  // eslint-disable-next-line @next/next/no-img-element -- Markdown does not give the size
  return <img src={`${base ?? ""}${src}`} alt={alt} loading="lazy" className="rounded-2xl" />;
}

/** Renders MDX body text from content/ with brand-styled typography. */
export function Mdx({ source }: { source: string }) {
  return (
    <div className="prose prose-lg max-w-none dark:prose-invert prose-headings:font-display prose-headings:text-ink prose-a:text-gold-ink prose-blockquote:border-s-secondary prose-strong:text-ink">
      <MDXRemote source={source} components={{ img: Picture }} />
    </div>
  );
}
