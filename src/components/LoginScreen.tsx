import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Loader2,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { SUBJECTS } from '../data/subjects';
import { loginOrRegisterParticipant } from '../services/quizService';
import type { ParticipantRecord, ParticipantRole } from '../types/quiz';

interface LoginScreenProps {
  onLoginSuccess: (participant: ParticipantRecord) => void;
  onOpenAdmin: () => void;
}

type StudentStep = 'studentId' | 'name';

export function LoginScreen({ onLoginSuccess, onOpenAdmin }: LoginScreenProps) {
  const [role, setRole] = useState<ParticipantRole | null>(null);
  const [studentStep, setStudentStep] = useState<StudentStep>('studentId');
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectRole = (selectedRole: ParticipantRole) => {
    setRole(selectedRole);
    setStudentStep('studentId');
    setStudentId('');
    setName('');
    setError('');
  };

  const handleResetRole = () => {
    setRole(null);
    setStudentStep('studentId');
    setStudentId('');
    setName('');
    setError('');
  };

  const handleStudentIdNext = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = studentId.trim();
    if (!trimmed) {
      setError('학번을 입력해 주세요.');
      return;
    }
    if (trimmed.length > 20) {
      setError('학번은 20자 이내로 입력해 주세요.');
      return;
    }
    setError('');
    setStudentStep('name');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('이름을 입력해 주세요.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const result = await loginOrRegisterParticipant(role, studentId, trimmedName);
      if (result.status === 'ok' && result.participant) {
        onLoginSuccess(result.participant);
      } else {
        setError(result.message ?? '로그인에 실패했습니다.');
      }
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('Quota exceeded')
          ? '오늘 데이터베이스 사용 한도에 도달했습니다. 내일 다시 시도해 주세요.'
          : '서버와 연결하는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-academic-grid flex flex-col justify-between">
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 lg:py-16 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Hero / Overview */}
          <section className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-sm font-semibold text-blue-700 tracking-tight">
                종업 전 기말고사 범위 총정리
              </p>
              <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.16]">
                기말고사 마무리
                <br />
                퀴즈 챌린지
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                국어, 수학, 사회, 과학 네 과목의 핵심 기말고사 문제를 퀴즈로
                풀어보며 한 학기를 마무리해 보세요. 과목마다 20문항 중 10문항이
                무작위로 출제됩니다.
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600 pt-1">
                <span className="font-medium text-slate-800">4개 과목</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>과목당 10문항 랜덤</span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="tabular-nums">문항당 10점 (총 400점 만점)</span>
              </div>
            </div>

            {/* 4-Subject Visual Preview Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {SUBJECTS.map((subject) => (
                <div
                  key={subject.key}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <img
                      src={subject.imagePath}
                      alt={`${subject.name} 일러스트`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="px-3 py-2.5 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      {subject.name}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      10문항
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Right Interactive Login Card */}
          <section className="lg:col-span-5 flex flex-col justify-center">
            <div className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-8 shadow-sm">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                  참여자 로그인
                </h2>
                <p className="text-sm text-slate-500 mt-1.5">
                  {role === null
                    ? '먼저 학생인지 선생님인지 선택해 주세요.'
                    : role === 'teacher'
                      ? '선생님 성함을 입력하면 바로 시작합니다.'
                      : studentStep === 'studentId'
                        ? '먼저 본인의 학번을 입력해 주세요.'
                        : '학번 확인이 끝났습니다. 이름을 입력해 주세요.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}

              {/* Step 1: Role Selection */}
              {role === null && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleSelectRole('student')}
                    className="group text-left p-5 rounded-xl border border-slate-200 bg-white hover:border-blue-600 hover:bg-blue-50/40 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
                  >
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <div className="text-lg font-bold text-slate-900">학생</div>
                    <p className="text-xs text-slate-500 mt-1">
                      학번 입력 후 이름 입력
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectRole('teacher')}
                    className="group text-left p-5 rounded-xl border border-slate-200 bg-white hover:border-slate-900 hover:bg-slate-50 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                  >
                    <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mb-4 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                      <UserCheck className="w-6 h-6" />
                    </div>
                    <div className="text-lg font-bold text-slate-900">선생님</div>
                    <p className="text-xs text-slate-500 mt-1">
                      이름 입력 후 바로 시작
                    </p>
                  </button>
                </div>
              )}

              {/* Step 2 (Teacher): Name Only */}
              {role === 'teacher' && (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="teacher-name"
                      className="block text-sm font-semibold text-slate-700 mb-2"
                    >
                      선생님 성함
                    </label>
                    <input
                      id="teacher-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={30}
                      autoFocus
                      placeholder="예: 홍길동"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 text-base placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleResetRole}
                      className="px-4 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      이전
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          확인 중...
                        </>
                      ) : (
                        <>
                          퀴즈 시작하기
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              {/* Step 2a (Student): Student ID */}
              {role === 'student' && studentStep === 'studentId' && (
                <form onSubmit={handleStudentIdNext} className="space-y-5">
                  <div>
                    <label
                      htmlFor="student-id"
                      className="block text-sm font-semibold text-slate-700 mb-2"
                    >
                      학번 (1단계 / 2단계)
                    </label>
                    <input
                      id="student-id"
                      type="text"
                      inputMode="numeric"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      maxLength={20}
                      autoFocus
                      placeholder="예: 10315"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 font-mono text-base tabular-nums placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleResetRole}
                      className="px-4 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      이전
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      다음 (이름 입력)
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}

              {/* Step 2b (Student): Name */}
              {role === 'student' && studentStep === 'name' && (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-sm">
                    <span className="text-slate-500">입력한 학번</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {studentId.trim()}
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="student-name"
                      className="block text-sm font-semibold text-slate-700 mb-2"
                    >
                      이름 (2단계 / 2단계)
                    </label>
                    <input
                      id="student-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={30}
                      autoFocus
                      placeholder="예: 김민수"
                      className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 text-base placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 transition-colors"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStudentStep('studentId');
                        setError('');
                      }}
                      className="px-4 py-3 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      학번 수정
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 px-5 py-3 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          확인 중...
                        </>
                      ) : (
                        <>
                          퀴즈 시작하기
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
                공정한 순위 집계를 위해 이미 참여한 학번과 선생님 성함은
                재참여가 제한됩니다.
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between text-xs text-slate-500">
        <span>기말고사 마무리 퀴즈 챌린지</span>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          관리자
        </button>
      </footer>
    </div>
  );
}
