"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { scoreQuiz, type QuizQuestion } from "@/lib/quiz";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export type QuizCommittee = {
  slug: string;
  name: string;
  icon: string;
  summary: string;
  topics: string[];
  /** who leads it, for the last step of the suggested path */
  head: string | null;
};

/**
 * "Which committee fits you?": one question at a time, then a committee, why it was suggested
 * and how to join it. Runs entirely in the browser; answers are not stored or sent anywhere.
 * Focus moves to the new question (or the result), so keyboard and screen reader users follow.
 */
export function CommitteeQuiz({
  questions,
  committees,
  joinUrl,
}: {
  questions: QuizQuestion[];
  committees: QuizCommittee[];
  joinUrl: string;
}) {
  const t = useTranslations("Home.quiz");
  const [picks, setPicks] = useState<number[]>([]);
  // the answer chosen earlier for the question shown, after pressing Back
  const [previous, setPrevious] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const step = picks.length;

  useEffect(() => {
    // not on the first render: that would pull the page down to the quiz
    if (!moved.current) return;
    const h = heading.current;
    h?.focus({ preventScroll: true });
    // a shorter or longer step can leave the heading off screen on phones
    const top = h?.getBoundingClientRect().top ?? 0;
    if (top < 80 || top > window.innerHeight * 0.7) h?.scrollIntoView({ block: "center" });
  }, [step]);

  const go = (next: number[], chosen: number | null = null) => {
    moved.current = true;
    setPrevious(chosen);
    setPicks(next);
  };

  const progress = (
    <div className="flex gap-1.5" aria-hidden="true">
      {questions.map((q, i) => (
        <span
          key={q.question}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors duration-300",
            i < step ? "bg-secondary" : "bg-ink/15",
          )}
        />
      ))}
    </div>
  );

  if (step === questions.length) {
    const result = scoreQuiz(questions, picks);
    const best = committees.find((c) => c.slug === result.best)!;
    const second = committees.find((c) => c.slug === result.second);
    const path = [
      t("path.learn", { topics: best.topics.slice(0, 3).join(t("comma")) }),
      t("path.apply", { committee: best.name }),
      best.head ? t("path.meet", { name: best.head }) : t("path.meetTeam"),
    ];
    return (
      <div>
        {progress}
        <div className="mt-8 flex items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-band text-secondary">
            <Icon name={best.icon} className="size-7" />
          </span>
          <div>
            <p className="text-ink/70">{t("resultIntro")}</p>
            <h3
              ref={heading}
              tabIndex={-1}
              className="text-2xl font-extrabold focus:outline-none sm:text-3xl"
            >
              {best.name}
            </h3>
          </div>
        </div>
        <p className="mt-4 text-lg text-ink/80">{best.summary}</p>

        <div className="mt-7 grid gap-7 md:grid-cols-2">
          <div>
            <h4 className="font-bold">{t("because")}</h4>
            <ul className="mt-3 space-y-2">
              {result.because.map((q) => (
                <li key={q} className="flex gap-2.5 text-ink/80">
                  <Icon name="check" className="mt-1 size-4 shrink-0 text-gold-ink" />
                  {questions[q].answers[picks[q]].text}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold">{t("pathTitle")}</h4>
            <ol className="mt-3 space-y-2">
              {path.map((text, i) => (
                <li key={text} className="flex gap-2.5 text-ink/80">
                  <span aria-hidden="true" className="w-4 shrink-0 font-bold text-gold-ink">
                    {i + 1}
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button href={joinUrl}>{t("join")}</Button>
          <Button href={`/tracks/${best.slug}`} variant="outline">
            {t("view")}
          </Button>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-ink/10 pt-5">
          {second && (
            <p className="text-ink/70">
              {t("second")}{" "}
              <Link
                href={`/tracks/${second.slug}`}
                className="font-semibold text-gold-ink underline underline-offset-4 hover:text-ink"
              >
                {second.name}
              </Link>
            </p>
          )}
          <button
            type="button"
            onClick={() => go([])}
            className="py-1 font-semibold text-ink/80 underline-offset-4 hover:text-ink hover:underline"
          >
            {t("again")}
          </button>
        </div>
      </div>
    );
  }

  const current = questions[step];
  return (
    <div>
      {progress}
      <div className="mt-4 flex min-h-8 items-center justify-between text-sm text-ink/70">
        <p>{t("step", { current: step + 1, total: questions.length })}</p>
        {step > 0 && (
          <button
            type="button"
            onClick={() => go(picks.slice(0, -1), picks[step - 1])}
            className="inline-flex items-center gap-1.5 py-1 font-semibold hover:text-ink"
          >
            <Icon name="arrow" className="size-4 rotate-180 rtl:rotate-0" />
            {t("back")}
          </button>
        )}
      </div>
      <h3
        ref={heading}
        tabIndex={-1}
        id="quiz-question"
        className="mt-3 text-xl font-bold text-balance focus:outline-none sm:text-2xl"
      >
        {current.question}
      </h3>
      <ul aria-labelledby="quiz-question" className="mt-6 grid gap-3">
        {current.answers.map((answer, i) => (
          <li key={answer.text}>
            <button
              type="button"
              onClick={() => go([...picks, i])}
              className={cn(
                "flex w-full items-center rounded-xl border-2 px-5 py-4 text-start font-medium transition-colors hover:border-secondary hover:bg-secondary/10",
                previous === i ? "border-secondary bg-secondary/10" : "border-ink/15",
              )}
            >
              {answer.text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
