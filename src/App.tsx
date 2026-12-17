import { useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminPasswordModal } from './components/AdminPasswordModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FinalLeaderboardScreen } from './components/FinalLeaderboardScreen';
import { LoginScreen } from './components/LoginScreen';
import { MainHub } from './components/MainHub';
import { QuizScreen } from './components/QuizScreen';
import { SubjectResultScreen } from './components/SubjectResultScreen';
import { drawRandomQuestions } from './data/questions';
import { recordSubjectCompletion } from './services/quizService';
import type {
  AnswerOutcome,
  ParticipantRecord,
  Question,
  SubjectKey,
} from './types/quiz';

type ScreenView =
  | 'login'
  | 'hub'
  | 'quiz'
  | 'subject_result'
  | 'final_leaderboard'
  | 'admin';

export default function App() {
  // Always start on the login screen on every fresh page load (never auto-restore session)
  const [view, setView] = useState<ScreenView>('login');
  const [previousViewBeforeAdmin, setPreviousViewBeforeAdmin] =
    useState<ScreenView>('login');
  const [showAdminModal, setShowAdminModal] = useState(false);

  const [participant, setParticipant] = useState<ParticipantRecord | null>(
    null,
  );
  const [activeSubject, setActiveSubject] = useState<SubjectKey | null>(null);
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [lastOutcomes, setLastOutcomes] = useState<AnswerOutcome[]>([]);
  const [isSavingQuiz, setIsSavingQuiz] = useState(false);
  const [saveError, setSaveError] = useState('');

  const handleLoginSuccess = (newParticipant: ParticipantRecord) => {
    setParticipant(newParticipant);
    setView('hub');
  };

  const handleSelectSubject = (subject: SubjectKey) => {
    setSaveError('');
    setActiveSubject(subject);
    setActiveQuestions(drawRandomQuestions(subject));
    setLastOutcomes([]);
    setView('quiz');
  };

  const handleCompleteQuiz = async (outcomes: AnswerOutcome[]) => {
    if (!participant || !activeSubject) return;
    setIsSavingQuiz(true);
    setSaveError('');
    try {
      const updated = await recordSubjectCompletion(
        participant,
        activeSubject,
        outcomes,
      );
      setParticipant(updated);
      setLastOutcomes(outcomes);
      setView('subject_result');
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('Quota exceeded')
          ? '오늘 데이터베이스 사용 한도에 도달했습니다. 내일 다시 시도해 주세요.'
          : '점수를 저장하는 중 오류가 발생했습니다. 다시 시도해 주세요.';
      setSaveError(msg);
    } finally {
      setIsSavingQuiz(false);
    }
  };

  const handleCancelQuiz = () => {
    setActiveSubject(null);
    setActiveQuestions([]);
    setView('hub');
  };

  const handleLogout = () => {
    setParticipant(null);
    setActiveSubject(null);
    setActiveQuestions([]);
    setLastOutcomes([]);
    setSaveError('');
    setView('login');
  };

  const handleRequestAdmin = () => {
    setPreviousViewBeforeAdmin(view);
    setShowAdminModal(true);
  };

  const handleAdminAuthenticated = () => {
    setShowAdminModal(false);
    setView('admin');
  };

  const handleCloseAdmin = () => {
    setView(
      previousViewBeforeAdmin === 'admin'
        ? participant
          ? 'hub'
          : 'login'
        : previousViewBeforeAdmin,
    );
  };

  return (
    <ErrorBoundary>
      {saveError && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-xl bg-rose-700 text-white text-sm font-semibold shadow-lg"
        >
          {saveError}
        </div>
      )}

      {view === 'login' && (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onOpenAdmin={handleRequestAdmin}
        />
      )}

      {view === 'hub' && participant && (
        <MainHub
          participant={participant}
          onSelectSubject={handleSelectSubject}
          onOpenLeaderboard={() => setView('final_leaderboard')}
          onOpenAdmin={handleRequestAdmin}
          onLogout={handleLogout}
        />
      )}

      {view === 'quiz' && participant && activeSubject && (
        <QuizScreen
          subject={activeSubject}
          questions={activeQuestions}
          isSaving={isSavingQuiz}
          onComplete={handleCompleteQuiz}
          onCancel={handleCancelQuiz}
        />
      )}

      {view === 'subject_result' && participant && activeSubject && (
        <SubjectResultScreen
          participant={participant}
          subject={activeSubject}
          outcomes={lastOutcomes}
          onGoToHub={() => setView('hub')}
          onGoToLeaderboard={() => setView('final_leaderboard')}
        />
      )}

      {view === 'final_leaderboard' && participant && (
        <FinalLeaderboardScreen
          participant={participant}
          onGoToHub={() => setView('hub')}
          onLogout={handleLogout}
        />
      )}

      {view === 'admin' && <AdminDashboard onClose={handleCloseAdmin} />}

      {showAdminModal && (
        <AdminPasswordModal
          onSuccess={handleAdminAuthenticated}
          onClose={() => setShowAdminModal(false)}
        />
      )}
    </ErrorBoundary>
  );
}
