import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { QUESTION_BANK } from '../data/questions';
import { SUBJECTS, SUBJECT_MAP } from '../data/subjects';
import {
  computeRankings,
  fetchAllParticipants,
  getSubjectScore,
} from '../services/quizService';
import type {
  ParticipantRecord,
  QuestionAnalyticsItem,
  SubjectKey,
} from '../types/quiz';

interface AdminDashboardProps {
  onClose: () => void;
}

type RoleFilter = 'all' | 'student' | 'teacher' | 'completed';

const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤'] as const;

export function AdminDashboard({ onClose }: AdminDashboardProps) {
  const [participants, setParticipants] = useState<ParticipantRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedSubject, setSelectedSubject] = useState<SubjectKey>('korean');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    setError('');
    try {
      const partList = await fetchAllParticipants();
      setParticipants(partList);
    } catch {
      setError('관리자 데이터를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const rankedParticipants = useMemo(() => {
    return computeRankings(participants);
  }, [participants]);

  const filteredRankings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankedParticipants.filter((p) => {
      if (roleFilter === 'student' && p.role !== 'student') return false;
      if (roleFilter === 'teacher' && p.role !== 'teacher') return false;
      if (roleFilter === 'completed' && !p.completedAll) return false;
      if (q) {
        const hay = `${p.studentId} ${p.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rankedParticipants, roleFilter, searchQuery]);

  // Average scores across real participants only (0000 is never recorded)
  const averages = useMemo(() => {
    const totalCount = participants.length;
    const completedAllList = participants.filter((p) => p.completedAll);

    const overallAvg =
      totalCount > 0
        ? participants.reduce((sum, p) => sum + p.totalScore, 0) / totalCount
        : 0;

    const completedAllAvg =
      completedAllList.length > 0
        ? completedAllList.reduce((sum, p) => sum + p.totalScore, 0) /
          completedAllList.length
        : 0;

    const subjectAverages = SUBJECTS.map((subj) => {
      const takers = participants.filter(
        (p) => getSubjectScore(p, subj.key) >= 0,
      );
      const avg =
        takers.length > 0
          ? takers.reduce(
              (sum, p) => sum + getSubjectScore(p, subj.key),
              0,
            ) / takers.length
          : 0;
      return {
        key: subj.key,
        name: subj.name,
        avg,
        takerCount: takers.length,
      };
    });

    return {
      totalCount,
      completedAllCount: completedAllList.length,
      overallAvg,
      completedAllAvg,
      subjectAverages,
    };
  }, [participants]);

  // Subject Question Analytics derived exclusively from real participants' recorded answers
  const subjectAnalytics = useMemo(() => {
    const counts = new Map<string, { correct: number; wrong: number }>();

    for (const p of participants) {
      for (const qId of p.correctQuestionIds ?? []) {
        const curr = counts.get(qId) ?? { correct: 0, wrong: 0 };
        curr.correct += 1;
        counts.set(qId, curr);
      }
      for (const qId of p.wrongQuestionIds ?? []) {
        const curr = counts.get(qId) ?? { correct: 0, wrong: 0 };
        curr.wrong += 1;
        counts.set(qId, curr);
      }
    }

    const items: QuestionAnalyticsItem[] = QUESTION_BANK[selectedSubject].map(
      (question) => {
        const stat = counts.get(question.id);
        const correctCount = stat?.correct ?? 0;
        const wrongCount = stat?.wrong ?? 0;
        const totalAttempts = correctCount + wrongCount;
        return {
          question,
          correctCount,
          wrongCount,
          totalAttempts,
          wrongRate:
            totalAttempts > 0 ? (wrongCount / totalAttempts) * 100 : 0,
          correctRate:
            totalAttempts > 0 ? (correctCount / totalAttempts) * 100 : 0,
        };
      },
    );

    const mostWrong = items
      .filter((item) => item.wrongCount > 0)
      .sort((a, b) => {
        if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
        if (b.wrongRate !== a.wrongRate) return b.wrongRate - a.wrongRate;
        return a.question.number - b.question.number;
      })
      .slice(0, 3);

    const mostCorrect = items
      .filter((item) => item.correctCount > 0)
      .sort((a, b) => {
        if (b.correctCount !== a.correctCount)
          return b.correctCount - a.correctCount;
        if (b.correctRate !== a.correctRate)
          return b.correctRate - a.correctRate;
        return a.question.number - b.question.number;
      })
      .slice(0, 3);

    return { mostWrong, mostCorrect };
  }, [participants, selectedSubject]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="돌아가기"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <span className="text-lg font-bold text-slate-900 whitespace-nowrap">
              관리자 통계 대시보드
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs text-slate-500">
              테스트 학번(0000)은 자동 미기록
            </span>

            <button
              type="button"
              onClick={loadData}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              새로고침
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-8">
        {isLoading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center text-slate-500 flex items-center justify-center gap-2.5">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>참여자 순위와 문항 통계를 불러오고 있습니다...</span>
          </div>
        ) : error ? (
          <div className="bg-white border border-rose-200 rounded-2xl p-10 text-center text-rose-700 text-sm">
            {error}
          </div>
        ) : (
          <>
            {/* KPI & Average Score Strip */}
            <section className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-semibold text-slate-500">
                    총 참여 인원
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-slate-900 tabular-nums mt-1.5">
                    {averages.totalCount}
                    <span className="text-sm font-sans font-medium text-slate-500 ml-1">
                      명
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    4과목 모두 완료 {averages.completedAllCount}명
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-semibold text-slate-500">
                    전체 참여자 평균 총점
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-blue-700 tabular-nums mt-1.5">
                    {averages.overallAvg.toFixed(1)}
                    <span className="text-sm font-sans font-medium text-slate-500 ml-1">
                      점
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    400점 만점 기준
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <div className="text-xs font-semibold text-slate-500">
                    4과목 완주자 평균 총점
                  </div>
                  <div className="text-3xl font-extrabold font-mono text-slate-900 tabular-nums mt-1.5">
                    {averages.completedAllCount > 0
                      ? averages.completedAllAvg.toFixed(1)
                      : '0.0'}
                    <span className="text-sm font-sans font-medium text-slate-500 ml-1">
                      점
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    4과목 완료 {averages.completedAllCount}명 평균
                  </div>
                </div>
              </div>

              {/* Per-Subject Average Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {averages.subjectAverages.map((subj) => (
                  <div
                    key={subj.key}
                    className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {subj.name} 평균
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        응시 {subj.takerCount}명
                      </div>
                    </div>
                    <div className="text-xl font-extrabold font-mono text-slate-900 tabular-nums">
                      {subj.takerCount > 0 ? subj.avg.toFixed(1) : '—'}
                      {subj.takerCount > 0 && (
                        <span className="text-xs font-sans font-normal text-slate-400 ml-0.5">
                          점
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Subject Question Analytics: Top 3 Most Missed & Top 3 Most Correct */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    과목별 오답·정답 TOP 3 문항 분석
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    과목을 선택하면 가장 많이 틀린 문제 3개와 가장 많이 맞춘 문제
                    3개를 확인할 수 있습니다.
                  </p>
                </div>

                {/* Subject Segmented Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl self-start">
                  {SUBJECTS.map((subject) => (
                    <button
                      key={subject.key}
                      type="button"
                      onClick={() => setSelectedSubject(subject.key)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        selectedSubject === subject.key
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {subject.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Most Missed Top 3 */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-rose-700">
                    <TrendingDown className="w-4 h-4" />
                    <span>
                      {SUBJECT_MAP[selectedSubject].name} · 가장 많이 틀린 문제
                      TOP 3
                    </span>
                  </div>

                  {subjectAnalytics.mostWrong.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-xs text-slate-500">
                      아직 {SUBJECT_MAP[selectedSubject].name} 오답 데이터가
                      없습니다.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden bg-white">
                      {subjectAnalytics.mostWrong.map((item, idx) => (
                        <div key={item.question.id} className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-rose-700 tabular-nums">
                              오답 {idx + 1}위 · {item.question.number}번 문항
                            </span>
                            <span className="font-mono font-semibold text-rose-700 tabular-nums">
                              오답 {item.wrongCount}회 / {item.totalAttempts}회 (
                              {item.wrongRate.toFixed(0)}%)
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-900 leading-relaxed">
                            {item.question.prompt}
                          </p>
                          <p className="text-xs text-slate-500">
                            정답:{' '}
                            <span className="font-semibold text-slate-700">
                              {CIRCLED_NUMS[item.question.answerIndex]}{' '}
                              {item.question.choices[item.question.answerIndex]}
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Most Correct Top 3 */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
                    <TrendingUp className="w-4 h-4" />
                    <span>
                      {SUBJECT_MAP[selectedSubject].name} · 가장 많이 맞춘 문제
                      TOP 3
                    </span>
                  </div>

                  {subjectAnalytics.mostCorrect.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-6 text-center text-xs text-slate-500">
                      아직 {SUBJECT_MAP[selectedSubject].name} 정답 데이터가
                      없습니다.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden bg-white">
                      {subjectAnalytics.mostCorrect.map((item, idx) => (
                        <div key={item.question.id} className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-emerald-700 tabular-nums">
                              정답 {idx + 1}위 · {item.question.number}번 문항
                            </span>
                            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                              정답 {item.correctCount}회 / {item.totalAttempts}회
                              ({item.correctRate.toFixed(0)}%)
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-900 leading-relaxed">
                            {item.question.prompt}
                          </p>
                          <p className="text-xs text-slate-500">
                            정답:{' '}
                            <span className="font-semibold text-slate-700">
                              {CIRCLED_NUMS[item.question.answerIndex]}{' '}
                              {item.question.choices[item.question.answerIndex]}
                            </span>
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* All Participants Ranking Table */}
            <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="p-6 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-slate-700" />
                  <h2 className="text-lg font-bold text-slate-900">
                    전체 참여자 순위표
                  </h2>
                  <span className="text-xs text-slate-500 tabular-nums">
                    ({filteredRankings.length}명)
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {/* Role Filter */}
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                    {(
                      [
                        ['all', '전체'],
                        ['student', '학생'],
                        ['teacher', '선생님'],
                        ['completed', '4과목 완료'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setRoleFilter(key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          roleFilter === key
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Search Input */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="학번 또는 이름 검색"
                      className="w-full sm:w-48 pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />
                  </div>
                </div>
              </div>

              {filteredRankings.length === 0 ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  조건에 해당하는 참여자가 없습니다.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                        <th className="px-5 py-3 font-semibold whitespace-nowrap">
                          순위
                        </th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">
                          구분
                        </th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">
                          학번
                        </th>
                        <th className="px-4 py-3 font-semibold whitespace-nowrap">
                          이름
                        </th>
                        <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                          국어
                        </th>
                        <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                          수학
                        </th>
                        <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                          사회
                        </th>
                        <th className="px-4 py-3 font-semibold text-right whitespace-nowrap">
                          과학
                        </th>
                        <th className="px-5 py-3 font-semibold text-right whitespace-nowrap">
                          총점
                        </th>
                        <th className="px-5 py-3 font-semibold text-right whitespace-nowrap">
                          진행
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRankings.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {p.rank}위
                          </td>
                          <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                            {p.role === 'teacher' ? '선생님' : '학생'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                            {p.role === 'teacher' ? '—' : p.studentId}
                          </td>
                          <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                            {p.name}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                            {p.koreanScore >= 0 ? `${p.koreanScore}` : '—'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                            {p.mathScore >= 0 ? `${p.mathScore}` : '—'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                            {p.socialScore >= 0 ? `${p.socialScore}` : '—'}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-right text-slate-700 tabular-nums whitespace-nowrap">
                            {p.scienceScore >= 0 ? `${p.scienceScore}` : '—'}
                          </td>
                          <td className="px-5 py-3.5 font-mono font-bold text-right text-blue-700 tabular-nums whitespace-nowrap">
                            {p.totalScore}점
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            {p.completedAll ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                완료
                              </span>
                            ) : (
                              <span className="text-xs text-slate-500 tabular-nums">
                                {p.completedCount}/4
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
