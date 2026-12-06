import { MDXRemote } from "next-mdx-remote/rsc";

/** Renders MDX body text from content/ with brand-styled typography. */
export function Mdx({ source }: { source: string }) {
  return (
    <div className="prose prose-lg max-w-none prose-headings:font-display prose-headings:text-primary prose-a:text-secondary-600 prose-blockquote:border-s-secondary prose-strong:text-primary">
      <MDXRemote source={source} />
    </div>
  );
}
