/** The committee quiz: each answer adds points to the committees it suits. */
export type QuizQuestion = {
  question: string;
  answers: { text: string; fits: Record<string, number> }[];
};

export type QuizResult = {
  best: string;
  /** a second committee that also scored well, if any */
  second: string | null;
  /** indexes of the questions whose answers pointed to the best committee */
  because: number[];
};

/** Scores one answer index per question. Later questions win ties: the last asks about goals. */
export function scoreQuiz(questions: QuizQuestion[], picks: number[]): QuizResult {
  const scores = new Map<string, number>();
  picks.forEach((pick, q) => {
    for (const [slug, points] of Object.entries(questions[q].answers[pick].fits)) {
      scores.set(slug, (scores.get(slug) ?? 0) + points + q * 0.01);
    }
  });
  const [best, second] = [...scores].sort((a, b) => b[1] - a[1]);
  return {
    best: best[0],
    second: second && second[1] >= 2 ? second[0] : null,
    because: picks.flatMap((pick, q) => (questions[q].answers[pick].fits[best[0]] ? [q] : [])),
  };
}
