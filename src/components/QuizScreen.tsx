import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  XCircle,
} from 'lucide-react';
import { POINTS_PER_QUESTION, SUBJECT_MAP } from '../data/subjects';
import type { AnswerOutcome, Question, SubjectKey } from '../types/quiz';

interface QuizScreenProps {
  subject: SubjectKey;
  questions: Question[];
  isSaving: boolean;
  onComplete: (outcomes: AnswerOutcome[]) => void;
  onCancel: () => void;
}

const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤'] as const;

export function QuizScreen({
  subject,
  questions,
  isSaving,
  onComplete,
  onCancel,
}: QuizScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [outcomes, setOutcomes] = useState<AnswerOutcome[]>([]);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const meta = SUBJECT_MAP[subject];
  const currentQuestion = questions[currentIndex];
  const isAnswered = selectedIndex !== null;
  const isCorrect =
    isAnswered && selectedIndex === currentQuestion.answerIndex;
  const currentScore = outcomes.reduce(
    (sum, item) => sum + (item.isCorrect ? POINTS_PER_QUESTION : 0),
    0,
  );
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleSelectChoice = (idx: number) => {
    if (isAnswered || isSaving) return;
    setSelectedIndex(idx);
    const correct = idx === currentQuestion.answerIndex;
    setOutcomes((prev) => [
      ...prev,
      {
        question: currentQuestion,
        selectedIndex: idx,
        isCorrect: correct,
      },
    ]);
  };

  const handleNext = () => {
    if (!isAnswered || isSaving) return;
    if (isLastQuestion) {
      onComplete(outcomes);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedIndex(null);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showExitConfirm || isSaving) return;
      if (!isAnswered && e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        handleSelectChoice(idx);
      } else if (isAnswered && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const progressPercent = ((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              className="p-2 -ml-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="과목 선택으로 돌아가기"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className={`text-base font-bold ${meta.accentText}`}>
              {meta.name} 퀴즈
            </span>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {currentIndex + 1} / {questions.length}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono font-semibold text-blue-700 tabular-nums">
              현재 {currentScore}점
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-slate-100 w-full overflow-hidden">
          <div
            className="h-full bg-blue-700 transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main Question Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-8 sm:py-10 flex flex-col justify-between gap-6">
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-9 space-y-6">
          {/* Question Prompt */}
          <div className="space-y-4">
            <div className="text-xs font-mono font-semibold text-slate-500 tabular-nums">
              문제 {currentIndex + 1} · {POINTS_PER_QUESTION}점
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug break-keep">
              {currentQuestion.prompt}
            </h1>

            {/* Structured Box (보기 / 조건 / 실험 결과 / 함수) */}
            {currentQuestion.boxLines && currentQuestion.boxLines.length > 0 && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-2">
                {currentQuestion.boxTitle && (
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    &lt;{currentQuestion.boxTitle}&gt;
                  </div>
                )}
                {currentQuestion.boxLines.map((line, i) => (
                  <p
                    key={i}
                    className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium whitespace-pre-wrap"
                  >
                    {line}
                  </p>
                ))}
              </div>
            )}

            {/* Structured Data Table (e.g., Science #4) */}
            {currentQuestion.table && (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-sm text-center border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {currentQuestion.table.headers.map((header, idx) => (
                        <th
                          key={idx}
                          className="px-3 py-2.5 font-semibold text-slate-700 whitespace-nowrap"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {currentQuestion.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="bg-white">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3 py-2.5 tabular-nums ${
                              cIdx === 0
                                ? 'font-semibold text-slate-900 bg-slate-50/50'
                                : 'font-mono text-slate-700'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Extra lines (ㄱ, ㄴ, ㄷ below table/data) */}
            {currentQuestion.extraLines && currentQuestion.extraLines.length > 0 && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-1.5">
                {currentQuestion.extraLines.map((line, i) => (
                  <p
                    key={i}
                    className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium"
                  >
                    {line}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* 5 Choices */}
          <div className="space-y-3 pt-2">
            {currentQuestion.choices.map((choice, idx) => {
              const isSelected = selectedIndex === idx;
              const isCorrectChoice = idx === currentQuestion.answerIndex;

              let buttonClasses =
                'border-slate-200 bg-white text-slate-800 hover:border-blue-500 hover:bg-blue-50/40';
              if (isAnswered) {
                if (isCorrectChoice) {
                  buttonClasses =
                    'border-emerald-600 bg-emerald-50 text-emerald-950';
                } else if (isSelected && !isCorrectChoice) {
                  buttonClasses = 'border-rose-500 bg-rose-50 text-rose-950';
                } else {
                  buttonClasses =
                    'border-slate-200 bg-slate-50/60 text-slate-400';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={isAnswered || isSaving}
                  onClick={() => handleSelectChoice(idx)}
                  className={`w-full text-left px-4 sm:px-5 py-3.5 sm:py-4 rounded-xl border transition-all flex items-start justify-between gap-4 cursor-pointer disabled:cursor-default ${buttonClasses}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="font-mono font-bold text-base shrink-0 mt-0.5">
                      {CIRCLED_NUMS[idx]}
                    </span>
                    <span className="text-sm sm:text-base font-medium leading-relaxed break-keep">
                      {choice}
                    </span>
                  </div>

                  {isAnswered && isCorrectChoice && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0 mt-1 whitespace-nowrap">
                      <CheckCircle2 className="w-4 h-4" />
                      정답
                    </span>
                  )}
                  {isAnswered && isSelected && !isCorrectChoice && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 shrink-0 mt-1 whitespace-nowrap">
                      <XCircle className="w-4 h-4" />
                      내 선택
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Immediate Feedback & Next Button */}
          {isAnswered && (
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="text-sm sm:text-base font-bold text-emerald-800">
                      정답입니다! (+{POINTS_PER_QUESTION}점)
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    <span className="text-sm sm:text-base font-bold text-rose-800">
                      아쉽습니다! 정답은{' '}
                      {CIRCLED_NUMS[currentQuestion.answerIndex]}번입니다.
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                disabled={isSaving}
                onClick={handleNext}
                className="px-6 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    점수 저장 중...
                  </>
                ) : isLastQuestion ? (
                  <>
                    과목 결과 확인하기
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    다음 문제
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </article>

        <p className="text-center text-xs text-slate-400">
          키보드 숫자 1~5로 선택하고 Enter로 다음 문제로 이동할 수 있습니다.
        </p>
      </main>

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              퀴즈를 중단할까요?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              지금 나가면 현재 풀고 있는 {meta.name} 과목 기록은 저장되지
              않습니다.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                계속 풀기
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
              >
                나가기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
