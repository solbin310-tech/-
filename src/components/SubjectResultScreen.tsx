import { ArrowRight, CheckCircle2, Trophy, XCircle } from 'lucide-react';
import {
  MAX_SUBJECT_SCORE,
  MAX_TOTAL_SCORE,
  POINTS_PER_QUESTION,
  SUBJECT_MAP,
} from '../data/subjects';
import { getRemainingSubjects } from '../services/quizService';
import type { AnswerOutcome, ParticipantRecord, SubjectKey } from '../types/quiz';

interface SubjectResultScreenProps {
  participant: ParticipantRecord;
  subject: SubjectKey;
  outcomes: AnswerOutcome[];
  onGoToHub: () => void;
  onGoToLeaderboard: () => void;
}

const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤'] as const;

export function SubjectResultScreen({
  participant,
  subject,
  outcomes,
  onGoToHub,
  onGoToLeaderboard,
}: SubjectResultScreenProps) {
  const meta = SUBJECT_MAP[subject];
  const correctCount = outcomes.filter((o) => o.isCorrect).length;
  const subjectScore = correctCount * POINTS_PER_QUESTION;
  const remaining = getRemainingSubjects(participant);

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8 sm:py-12 px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Summary Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-9">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className={`text-sm font-bold ${meta.accentText}`}>
                {meta.name} 과목 완료
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                {meta.name} 점수{' '}
                <span className="font-mono text-blue-700 tabular-nums">
                  {subjectScore}점
                </span>
              </h1>
              <p className="text-sm text-slate-600 tabular-nums">
                10문항 중 {correctCount}문항 정답 · 완료 과목{' '}
                {participant.completedCount} / 4과목
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-6 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
              <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">{meta.name} 점수</div>
                <div className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums mt-0.5">
                  {subjectScore}
                  <span className="text-xs font-medium text-slate-400 ml-1">
                    / {MAX_SUBJECT_SCORE}
                  </span>
                </div>
              </div>
              <div className="px-4 py-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-xs text-blue-700 font-semibold">
                  현재 총점
                </div>
                <div className="text-2xl font-extrabold font-mono text-blue-800 tabular-nums mt-0.5">
                  {participant.totalScore}
                  <span className="text-xs font-medium text-blue-500 ml-1">
                    / {MAX_TOTAL_SCORE}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              {participant.completedAll
                ? '모든 과목을 완료했습니다! 최종 총점과 실시간 순위를 확인해 보세요.'
                : `아직 남은 과목(${remaining
                    .map((k) => SUBJECT_MAP[k].name)
                    .join(', ')})도 도전해보세요!`}
            </p>

            {participant.completedAll ? (
              <button
                type="button"
                onClick={onGoToLeaderboard}
                className="px-6 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Trophy className="w-4 h-4" />
                최종 총점 및 순위 보기
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoToHub}
                className="px-6 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                메인화면으로 돌아가기
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* Question-by-Question Review */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              풀이 결과 확인
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              정답 {correctCount} · 오답 {outcomes.length - correctCount}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {outcomes.map((item, idx) => (
              <div
                key={item.question.id}
                className="px-6 py-4 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold tabular-nums">
                      Q{idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    {item.isCorrect ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        정답 (+10점)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                        <XCircle className="w-3.5 h-3.5" />
                        오답 (0점)
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-900 leading-relaxed">
                    {item.question.prompt}
                  </p>
                  {!item.isCorrect && (
                    <p className="text-xs text-slate-600 pt-0.5">
                      정답:{' '}
                      <span className="font-semibold text-emerald-700">
                        {CIRCLED_NUMS[item.question.answerIndex]}{' '}
                        {item.question.choices[item.question.answerIndex]}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
