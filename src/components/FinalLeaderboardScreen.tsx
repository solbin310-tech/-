import { useEffect, useState } from 'react';
import {
  Award,
  Home,
  Loader2,
  LogOut,
  Medal,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import { MAX_SUBJECT_SCORE, MAX_TOTAL_SCORE, SUBJECTS } from '../data/subjects';
import {
  computeRankings,
  fetchAllParticipants,
  getSubjectScore,
} from '../services/quizService';
import type { ParticipantRecord, RankedParticipant } from '../types/quiz';

interface FinalLeaderboardScreenProps {
  participant: ParticipantRecord;
  onGoToHub: () => void;
  onLogout: () => void;
}

export function FinalLeaderboardScreen({
  participant,
  onGoToHub,
  onLogout,
}: FinalLeaderboardScreenProps) {
  const [rankedList, setRankedList] = useState<RankedParticipant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLeaderboard = async () => {
    setIsLoading(true);
    setError('');
    try {
      const all = await fetchAllParticipants();
      const ranked = computeRankings(all);
      setRankedList(ranked);
    } catch {
      setError('순위표를 불러오는 중 문제가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadLeaderboard();
  }, [participant.id, participant.totalScore]);

  const top3 = rankedList.slice(0, 3);
  const myEntry = participant.isTestAccount
    ? computeRankings([...rankedList, participant]).find(
        (item) => item.id === participant.id,
      )
    : rankedList.find((item) => item.id === participant.id);
  const totalParticipants = participant.isTestAccount
    ? rankedList.length + 1
    : rankedList.length;

  const formatLabel = (item: ParticipantRecord) =>
    item.role === 'teacher'
      ? `${item.name} 선생님`
      : `${item.studentId} ${item.name}`;

  return (
    <div className="min-h-screen bg-academic-grid py-8 sm:py-12 px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Hero Score & My Rank */}
        <section className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-7">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-blue-700">
                4개 과목 모두 완료
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                수고했습니다, {participant.name}
                {participant.role === 'teacher' ? ' 선생님' : '님'}!
              </h1>
              <p className="text-sm text-slate-600">
                {participant.isTestAccount
                  ? '테스트 학번(0000)으로 완료했습니다. 테스트 결과는 순위표와 통계에 저장되지 않습니다.'
                  : '기말고사 범위 4개 과목(총 40문항)을 모두 완주했습니다.'}
              </p>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="px-5 py-4 rounded-xl bg-slate-900 text-white text-center min-w-[132px]">
                <div className="text-xs text-slate-300">최종 총점</div>
                <div className="text-3xl font-extrabold font-mono tabular-nums mt-0.5">
                  {participant.totalScore}
                  <span className="text-sm font-normal text-slate-400 ml-0.5">
                    점
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {MAX_TOTAL_SCORE}점 만점
                </div>
              </div>

              <div className="px-5 py-4 rounded-xl bg-blue-50 border border-blue-200 text-center min-w-[132px]">
                <div className="text-xs font-semibold text-blue-700">
                  나의 현재 순위
                </div>
                <div className="text-3xl font-extrabold font-mono text-blue-800 tabular-nums mt-0.5">
                  {isLoading ? '—' : myEntry ? `${myEntry.rank}위` : '—'}
                </div>
                <div className="text-[11px] text-blue-600 tabular-nums">
                  {isLoading ? '집계 중' : `전체 ${totalParticipants}명 중`}
                </div>
              </div>
            </div>
          </div>

          {/* 4-Subject Score Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            {SUBJECTS.map((subject) => {
              const score = Math.max(0, getSubjectScore(participant, subject.key));
              return (
                <div
                  key={subject.key}
                  className="px-4 py-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between"
                >
                  <span className="text-sm font-semibold text-slate-700">
                    {subject.name}
                  </span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums">
                    {score}
                    <span className="text-xs font-normal text-slate-400">
                      /{MAX_SUBJECT_SCORE}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top 3 Leaderboard */}
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-600" />
              <h2 className="text-lg font-bold text-slate-900">
                현재 순위 TOP 3
              </h2>
            </div>
            <button
              type="button"
              onClick={loadLeaderboard}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              새로고침
            </button>
          </div>

          {isLoading ? (
            <div className="p-10 text-center text-slate-500 text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              순위를 집계하고 있습니다...
            </div>
          ) : error ? (
            <div className="p-8 text-center text-rose-600 text-sm">{error}</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {top3.length === 0 && (
                <div className="px-6 py-8 text-center text-sm text-slate-500">
                  아직 기록된 참여자가 없습니다.
                </div>
              )}
              {top3.map((entry, idx) => {
                const isMe = entry.id === participant.id;
                const RankIcon = idx === 0 ? Trophy : idx === 1 ? Medal : Award;
                const iconColor =
                  idx === 0
                    ? 'text-amber-600 bg-amber-50'
                    : idx === 1
                      ? 'text-slate-600 bg-slate-100'
                      : 'text-orange-700 bg-orange-50';

                return (
                  <div
                    key={entry.id}
                    className={`px-6 py-4 flex items-center justify-between gap-4 ${
                      isMe ? 'bg-blue-50/70' : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconColor}`}
                      >
                        <RankIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            {entry.rank}위
                          </span>
                          <span className="font-bold text-slate-900 truncate">
                            {formatLabel(entry)}
                          </span>
                          {isMe && (
                            <span className="text-xs font-bold text-blue-700">
                              (나)
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          국어 {entry.koreanScore >= 0 ? entry.koreanScore : '-'} ·
                          수학 {entry.mathScore >= 0 ? entry.mathScore : '-'} ·
                          사회 {entry.socialScore >= 0 ? entry.socialScore : '-'} ·
                          과학 {entry.scienceScore >= 0 ? entry.scienceScore : '-'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xl font-extrabold font-mono text-slate-900 tabular-nums">
                        {entry.totalScore}점
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {entry.completedCount}/4과목
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* If current user is outside Top 3, clearly display their row underneath */}
              {myEntry && !top3.some((e) => e.id === myEntry.id) && (
                <div className="px-6 py-4 bg-blue-50/80 border-t-2 border-blue-200 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-700 text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                      {myEntry.rank}위
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 truncate">
                          {formatLabel(myEntry)}
                        </span>
                        <span className="text-xs font-bold text-blue-700">
                          (내 순위)
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        국어 {myEntry.koreanScore >= 0 ? myEntry.koreanScore : '-'} ·
                        수학 {myEntry.mathScore >= 0 ? myEntry.mathScore : '-'} ·
                        사회 {myEntry.socialScore >= 0 ? myEntry.socialScore : '-'} ·
                        과학 {myEntry.scienceScore >= 0 ? myEntry.scienceScore : '-'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xl font-extrabold font-mono text-blue-800 tabular-nums">
                      {myEntry.totalScore}점
                    </div>
                    <div className="text-[11px] text-blue-600 tabular-nums">
                      전체 {totalParticipants}명 중 {myEntry.rank}위
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onGoToHub}
            className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            메인화면 보기
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            종료하고 로그인 화면으로
          </button>
        </div>
      </div>
    </div>
  );
}
