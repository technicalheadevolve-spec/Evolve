import { MDXRemote } from "next-mdx-remote/rsc";

/** Renders MDX body text from content/ with brand-styled typography. */
export function Mdx({ source }: { source: string }) {
  return (
    <div className="prose prose-lg max-w-none dark:prose-invert prose-headings:font-display prose-headings:text-ink prose-a:text-gold-ink prose-blockquote:border-s-secondary prose-strong:text-ink">
      <MDXRemote source={source} />
    </div>
  );
}
