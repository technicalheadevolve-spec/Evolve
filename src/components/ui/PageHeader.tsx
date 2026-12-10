import { Container } from "./Container";
import { ThreeScene } from "@/components/three/ThreeScene";

/** Navy banner at the top of every inner page. */
export function PageHeader({
  title,
  subtitle,
  eyebrow,
  children,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  /** shown at the end of the banner, e.g. a sign-out button */
  children?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-band py-16 text-white sm:py-20">
      <ThreeScene variant="dark" />
      <div
        aria-hidden="true"
        className="absolute end-[-6rem] -top-24 size-72 rounded-full border-[18px] border-secondary/20"
      />
      <Container className="relative flex flex-wrap items-end justify-between gap-6">
        <div>
          {eyebrow && (
            <p className="mb-3 text-xs font-bold tracking-[0.2em] text-secondary uppercase">
              {eyebrow}
            </p>
          )}
          <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
          <span className="mt-5 block h-1 w-16 rounded-full bg-accent" aria-hidden="true" />
          {subtitle && <p className="mt-5 max-w-2xl text-lg text-white/75">{subtitle}</p>}
        </div>
        {children}
      </Container>
    </section>
  );
}
