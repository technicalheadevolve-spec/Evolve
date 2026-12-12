"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export type ExplorerCommittee = {
  slug: string;
  name: string;
  icon: string;
  summary: string;
  topics: string[];
  tools: string[];
  leaders: { name: string; role: string; photo: string | null }[];
};

/**
 * Point at, focus or tap a committee to see what it works on and who leads it (WAI-ARIA tabs).
 * Every panel is in the page's HTML; without JavaScript they all show, one after the other.
 */
export function CommitteeExplorer({ committees }: { committees: ExplorerCommittee[] }) {
  const t = useTranslations("Home.explorer");
  const tt = useTranslations("Tracks");
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  // a short pause before a hover counts, so crossing the list doesn't flick through it
  const hover = useRef<ReturnType<typeof setTimeout>>(undefined);

  const move = (i: number) => {
    const next = (i + committees.length) % committees.length;
    setSelected(next);
    tabs.current[next]?.focus();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const rtl = document.documentElement.dir === "rtl";
    const forward = ["ArrowDown", rtl ? "ArrowLeft" : "ArrowRight"];
    const backward = ["ArrowUp", rtl ? "ArrowRight" : "ArrowLeft"];
    if (forward.includes(e.key)) move(selected + 1);
    else if (backward.includes(e.key)) move(selected - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(committees.length - 1);
    else return;
    e.preventDefault();
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[20rem_1fr] lg:gap-8">
      <noscript>
        <style>{`[data-committee-panel]{display:block!important;visibility:visible!important;grid-area:auto!important;margin-bottom:3rem}`}</style>
      </noscript>
      <div
        role="tablist"
        aria-label={t("label")}
        onKeyDown={onKeyDown}
        className="grid auto-rows-fr grid-cols-2 gap-2 lg:grid-cols-1"
      >
        {committees.map((c, i) => (
          <button
            key={c.slug}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`committee-tab-${c.slug}`}
            aria-selected={i === selected}
            aria-controls={`committee-panel-${c.slug}`}
            tabIndex={i === selected ? 0 : -1}
            onClick={() => setSelected(i)}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              hover.current = setTimeout(() => setSelected(i), 90);
            }}
            onPointerLeave={() => clearTimeout(hover.current)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-start text-sm leading-snug font-semibold transition-colors sm:text-base",
              i === selected ? "bg-secondary text-primary" : "bg-canvas text-ink hover:bg-ink/5",
            )}
          >
            <Icon
              name={c.icon}
              className={cn("size-5 shrink-0", i !== selected && "text-gold-ink")}
            />
            {c.name}
          </button>
        ))}
      </div>

      {/* on wide screens the panels share one grid cell, so the section keeps its height */}
      <div className="grid rounded-2xl bg-canvas p-6 sm:p-8">
        {committees.map((c, i) => (
          <div
            key={c.slug}
            role="tabpanel"
            id={`committee-panel-${c.slug}`}
            aria-labelledby={`committee-tab-${c.slug}`}
            data-committee-panel=""
            className={cn(
              "flex flex-col [grid-area:1/1]",
              i !== selected && "invisible max-lg:hidden",
            )}
          >
            <h3 className="text-2xl font-extrabold">{c.name}</h3>
            <p className="mt-2 max-w-2xl text-lg text-ink/80">{c.summary}</p>

            <div className="mt-6 grid gap-x-10 gap-y-6 md:grid-cols-2">
              <div>
                <h4 className="font-bold">{tt("topics")}</h4>
                <ul className="mt-3 space-y-2 text-ink/80">
                  {c.topics.map((topic) => (
                    <li key={topic} className="flex gap-2.5">
                      <Icon name="check" className="mt-1 size-4 shrink-0 text-gold-ink" />
                      {topic}
                    </li>
                  ))}
                </ul>
                {c.tools.length > 0 && (
                  <>
                    <h4 className="mt-6 font-bold">{tt("tools")}</h4>
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {c.tools.map((tool) => (
                        <li key={tool}>
                          <Badge tone="gold">
                            <bdi>{tool}</bdi>
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
              <div>
                <h4 className="font-bold">{tt("leaders")}</h4>
                {c.leaders.length === 0 ? (
                  <p className="mt-3 text-ink/70">{tt("leadersSoon")}</p>
                ) : (
                  <ul className="mt-3 space-y-3">
                    {c.leaders.map((m) => (
                      <li key={m.name} className="flex items-center gap-3">
                        {m.photo ? (
                          <Image
                            src={m.photo}
                            alt=""
                            width={320}
                            height={320}
                            sizes="48px"
                            className="size-12 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-band text-secondary">
                            <Icon name="user" className="size-5" />
                          </span>
                        )}
                        <div className="min-w-0 leading-snug">
                          <p className="font-semibold">
                            <bdi>{m.name}</bdi>
                          </p>
                          <p className="text-sm text-ink/70">{m.role}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="mt-auto pt-8">
              <Button href={`/tracks/${c.slug}`} variant="secondary">
                {t("open")}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
