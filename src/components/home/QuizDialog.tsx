"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { CommitteeQuiz, type QuizCommittee } from "./CommitteeQuiz";
import type { QuizQuestion } from "@/lib/quiz";

/**
 * The home page's main button: "Which committee fits you?". It opens the quiz in a pop-up
 * (a native <dialog>, so focus stays inside and Escape closes it). Each opening starts over.
 */
export function QuizDialog({
  questions,
  committees,
  joinUrl,
}: {
  questions: QuizQuestion[];
  committees: QuizCommittee[];
  joinUrl: string;
}) {
  const t = useTranslations("Home.quiz");
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [round, setRound] = useState(0);

  // the page behind doesn't scroll while the pop-up is open
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const onClose = () => document.documentElement.style.removeProperty("overflow");
    d.addEventListener("close", onClose);
    return () => {
      d.removeEventListener("close", onClose);
      onClose();
    };
  }, []);

  const open = () => {
    setRound((r) => r + 1);
    document.documentElement.style.overflow = "hidden";
    dialog.current?.showModal();
  };

  return (
    <>
      <button type="button" onClick={open} className={buttonClass()} aria-haspopup="dialog">
        {t("title")}
        <Icon name="arrow" aria-hidden="true" className="size-4 nudge rtl:rotate-180" />
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        // a click on the dark area around the box closes it
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(46rem,calc(100%-2rem))] overflow-y-auto overscroll-contain rounded-2xl bg-surface text-ink shadow-2xl backdrop:bg-black/60 open:motion-safe:animate-enter"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-2xl font-extrabold sm:text-3xl">
              {t("title")}
            </h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label={t("close")}
              className="-me-2 -mt-1 inline-flex size-10 shrink-0 pressable items-center justify-center rounded-full text-ink/70 hover:bg-ink/5 hover:text-ink"
            >
              <Icon name="close" aria-hidden="true" className="size-5" />
            </button>
          </div>
          <p className="mt-2 mb-6 text-ink/70">{t("subtitle")}</p>
          {round > 0 && (
            <CommitteeQuiz
              key={round}
              questions={questions}
              committees={committees}
              joinUrl={joinUrl}
            />
          )}
        </div>
      </dialog>
    </>
  );
}
