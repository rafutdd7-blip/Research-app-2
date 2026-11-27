import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';

export interface QuizQuestion {
  id: string;
  question: string;
  options: { id: string; text: string }[];
  correctId: string;
  explanation: string;
}

export const AssessmentQuiz: React.FC<{
  quizId: string;
  title: string;
  subtitle?: string;
  questions: QuizQuestion[];
}> = ({ quizId, title, subtitle, questions }) => {
  const { setQuizScore } = useWorkspace();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const score = questions.filter((q) => answers[q.id] === q.correctId).length;
  const allAnswered = questions.every((q) => !!answers[q.id]);

  const handleSubmit = () => {
    setSubmitted(true);
    setQuizScore(quizId, score, questions.length);
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="research-surface my-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <div>
          <h4 className="font-display text-base font-bold text-[var(--text-primary)]">{title}</h4>
          {subtitle ? <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p> : null}
        </div>
        {submitted ? (
          <span
            className={`font-mono-code rounded-md border px-2.5 py-1 text-xs font-bold tabular-nums ${
              score === questions.length
                ? 'border-[var(--status-success)]/35 bg-[var(--status-success-soft)] text-[var(--status-success)]'
                : 'border-[var(--status-warning)]/35 bg-[var(--status-warning-soft)] text-[var(--status-warning)]'
            }`}
          >
            Score: {score} / {questions.length}
          </span>
        ) : null}
      </div>

      <div className="space-y-4">
        {questions.map((q, qi) => {
          const chosen = answers[q.id];
          return (
            <div
              key={q.id}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4"
            >
              <p className="mb-2.5 text-sm font-semibold text-[var(--text-primary)]">
                <span className="font-mono-code mr-2 text-xs text-[var(--accent-teal)]">
                  Q{qi + 1}.
                </span>
                {q.question}
              </p>
              <div className="space-y-1.5">
                {q.options.map((opt) => {
                  const isChosen = chosen === opt.id;
                  const isCorrect = opt.id === q.correctId;
                  let rowCls =
                    'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/50';
                  if (submitted) {
                    if (isCorrect) {
                      rowCls =
                        'border-[var(--status-success)]/45 bg-[var(--status-success-soft)] text-[var(--text-primary)]';
                    } else if (isChosen && !isCorrect) {
                      rowCls =
                        'border-[var(--status-error)]/45 bg-[var(--status-error-soft)] text-[var(--text-primary)]';
                    }
                  } else if (isChosen) {
                    rowCls = 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]';
                  }

                  return (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-2.5 rounded border px-3 py-2 text-sm transition-colors ${rowCls}`}
                    >
                      <input
                        type="radio"
                        name={`${quizId}-${q.id}`}
                        value={opt.id}
                        checked={isChosen}
                        disabled={submitted}
                        onChange={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: opt.id,
                          }))
                        }
                        className="accent-[var(--accent-teal)]"
                      />
                      <span className="flex-1">{opt.text}</span>
                      {submitted && isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--status-success)]" />
                      ) : null}
                      {submitted && isChosen && !isCorrect ? (
                        <XCircle className="h-4 w-4 shrink-0 text-[var(--status-error)]" />
                      ) : null}
                    </label>
                  );
                })}
              </div>
              {submitted ? (
                <div className="mt-2.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">Explanation: </strong>
                  {q.explanation}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!submitted ? (
          <button
            type="button"
            disabled={!allAnswered}
            onClick={handleSubmit}
            className="rounded-md bg-[var(--accent-teal)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-teal-hover)] disabled:opacity-45"
          >
            Check Answers ({Object.keys(answers).length}/{questions.length})
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Retry Assessment</span>
          </button>
        )}
      </div>
    </div>
  );
};
