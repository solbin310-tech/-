import {
  ArrowRight,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { MAX_SUBJECT_SCORE, MAX_TOTAL_SCORE, SUBJECTS, SUBJECT_MAP } from '../data/subjects';
import { getRemainingSubjects, getSubjectScore } from '../services/quizService';
import type { ParticipantRecord, SubjectKey } from '../types/quiz';

interface MainHubProps {
  participant: ParticipantRecord;
  onSelectSubject: (subject: SubjectKey) => void;
  onOpenLeaderboard: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

export function MainHub({
  participant,
  onSelectSubject,
  onOpenLeaderboard,
  onOpenAdmin,
  onLogout,
}: MainHubProps) {
  const remainingSubjects = getRemainingSubjects(participant);
  const remainingNames = remainingSubjects
    .map((key) => SUBJECT_MAP[key].name)
    .join(', ');

  const participantLabel =
    participant.role === 'teacher'
      ? `${participant.name} 선생님`
      : `${participant.studentId} ${participant.name}`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Bar Contract: 3 zones */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            기말고사 퀴즈 챌린지
          </span>

          <div className="hidden sm:flex items-center gap-3 text-sm text-slate-600 truncate">
            <span className="font-semibold text-slate-900 truncate">
              {participantLabel}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="tabular-nums whitespace-nowrap">
              완료 {participant.completedCount} / 4과목
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono font-semibold text-blue-700 tabular-nums whitespace-nowrap">
              {participant.totalScore}점
            </span>
          </div>

          <div className="flex items-center shrink-0">
            {participant.completedAll ? (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="px-4 py-2 rounded-lg bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trophy className="w-3.5 h-3.5" />
                최종 순위 보기
              </button>
            ) : (
              <button
                type="button"
                onClick={onLogout}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                처음으로
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 sm:py-10 space-y-8">
        {/* Progress & Encouragement Banner */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="text-sm text-slate-500 flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-slate-800">
                  {participantLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  진행률 {participant.completedCount}/4과목
                </span>
              </div>

              {participant.completedCount === 0 && (
                <>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    도전할 과목을 선택해 주세요
                  </h1>
                  <p className="text-sm text-slate-600">
                    네 과목을 모두 완료하면 전체 순위표와 나의 순위를 확인할 수
                    있습니다.
                  </p>
                </>
              )}

              {participant.completedCount > 0 && !participant.completedAll && (
                <>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    현재 총점{' '}
                    <span className="text-blue-700 font-mono tabular-nums">
                      {participant.totalScore}점
                    </span>
                    을 기록 중입니다
                  </h1>
                  <p className="text-sm sm:text-base text-slate-700">
                    아직 도전하지 않은{' '}
                    <strong className="font-bold text-slate-900">
                      {remainingNames}
                    </strong>{' '}
                    과목도 도전해보세요!
                  </p>
                </>
              )}

              {participant.completedAll && (
                <>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    네 과목을 모두 완료했습니다!
                  </h1>
                  <p className="text-sm sm:text-base text-slate-600">
                    최종 총점은{' '}
                    <strong className="font-mono font-bold text-blue-700 tabular-nums">
                      {participant.totalScore}점 / {MAX_TOTAL_SCORE}점
                    </strong>
                    입니다. 아래 버튼으로 실시간 순위를 확인해 보세요.
                  </p>
                </>
              )}
            </div>

            {/* Compact Score Readout */}
            <div className="flex items-center gap-6 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
              <div>
                <div className="text-xs text-slate-500">현재 총점</div>
                <div className="text-3xl font-extrabold font-mono text-slate-900 tabular-nums mt-0.5">
                  {participant.totalScore}
                  <span className="text-sm font-medium text-slate-400 ml-1">
                    / {MAX_TOTAL_SCORE}
                  </span>
                </div>
              </div>

              {participant.completedAll ? (
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Trophy className="w-4 h-4" />
                  최종 순위 확인
                </button>
              ) : remainingSubjects.length > 0 && participant.completedCount > 0 ? (
                <button
                  type="button"
                  onClick={() => onSelectSubject(remainingSubjects[0])}
                  className="px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {SUBJECT_MAP[remainingSubjects[0]].name} 도전하기
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Remaining Subjects Prompt Strip when partially done */}
          {participant.completedCount > 0 && !participant.completedAll && (
            <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-slate-800">
                남은 과목 바로 도전하기
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {remainingSubjects.map((key) => {
                  const meta = SUBJECT_MAP[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectSubject(key)}
                      className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {meta.name} 풀기
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 4 Subject Cards */}
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">과목 선택</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              과목당 10문항 · 문항당 10점
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SUBJECTS.map((subject) => {
              const score = getSubjectScore(participant, subject.key);
              const isCompleted = score >= 0;

              return (
                <div
                  key={subject.key}
                  className={`bg-white border rounded-2xl overflow-hidden transition-all flex flex-col sm:flex-row ${
                    isCompleted
                      ? 'border-slate-200 opacity-90'
                      : 'border-slate-200 hover:border-blue-500 hover:shadow-sm'
                  }`}
                >
                  <div className="sm:w-44 aspect-[4/3] sm:aspect-auto bg-slate-100 shrink-0 overflow-hidden">
                    <img
                      src={subject.imagePath}
                      alt={`${subject.name} 과목 일러스트`}
                      referrerPolicy="no-referrer"
                      className={`w-full h-full object-cover ${
                        isCompleted ? 'grayscale-[30%]' : ''
                      }`}
                    />
                  </div>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xl font-bold text-slate-900">
                          {subject.name}
                        </h3>
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4" />
                            완료
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-blue-700">
                            미도전
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        {subject.subtitle}
                      </p>
                      <div className="text-xs text-slate-500 mt-2.5 flex items-center gap-2">
                        <span>20문항 중 10문항 랜덤</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {MAX_SUBJECT_SCORE}점 만점
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      {isCompleted ? (
                        <>
                          <span className="text-sm text-slate-500">
                            획득 점수
                          </span>
                          <span className="text-lg font-bold font-mono text-slate-900 tabular-nums">
                            {score}점{' '}
                            <span className="text-xs font-normal text-slate-400">
                              / {MAX_SUBJECT_SCORE}
                            </span>
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-xs text-slate-500">
                            클릭해서 바로 시작
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectSubject(subject.key)}
                            className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            도전하기
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer with Corner Admin Button */}
      <footer className="max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between border-t border-slate-200/70 text-xs text-slate-500">
        <span>기말고사 마무리 퀴즈 챌린지</span>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          관리자
        </button>
      </footer>
    </div>
  );
}
