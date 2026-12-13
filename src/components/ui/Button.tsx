import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost-light";

const styles: Record<Variant, string> = {
  primary: "shine bg-secondary text-primary hover:bg-secondary-600",
  secondary: "bg-ink text-canvas hover:bg-ink/85",
  outline: "border-2 border-ink text-ink hover:bg-ink hover:text-canvas",
  "ghost-light": "border-2 border-white/30 text-white hover:border-secondary hover:text-secondary",
};

type Props = {
  href: string;
  variant?: Variant;
  className?: string;
  onClick?: () => void;
  children: React.ReactNode;
};

/** The button look, for a real <button> that opens something instead of going to a page. */
export function buttonClass(variant: Variant = "primary", className?: string) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold pressable",
    styles[variant],
    className,
  );
}

/** Internal hrefs go through the locale-aware Link, external ones open in a new tab. */
export function Button({ href, variant = "primary", className, onClick, children }: Props) {
  const cls = buttonClass(variant, className);
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls} onClick={onClick}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} onClick={onClick}>
      {children}
    </Link>
  );
}
