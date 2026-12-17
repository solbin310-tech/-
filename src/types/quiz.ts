import type { Timestamp } from 'firebase/firestore';

export type SubjectKey = 'korean' | 'math' | 'social' | 'science';

export type ParticipantRole = 'student' | 'teacher';

export interface QuestionTableData {
  headers: string[];
  rows: string[][];
}

export interface Question {
  id: string; // e.g., 'korean_1'
  subject: SubjectKey;
  number: number; // 1..20
  prompt: string;
  boxTitle?: string;
  boxLines?: string[];
  table?: QuestionTableData;
  extraLines?: string[];
  choices: [string, string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3 | 4; // 0-indexed (0 => ①/1번)
}

export interface SubjectMeta {
  key: SubjectKey;
  name: string;
  subtitle: string;
  imagePath: string;
  accentText: string;
  accentBg: string;
  accentSoftBg: string;
  accentBorder: string;
  scoreField: 'koreanScore' | 'mathScore' | 'socialScore' | 'scienceScore';
}

export interface ParticipantRecord {
  id: string;
  role: ParticipantRole;
  studentId: string;
  name: string;
  isTestAccount: boolean;
  koreanScore: number; // -1 if not taken, 0..100
  mathScore: number;
  socialScore: number;
  scienceScore: number;
  totalScore: number; // 0..400
  completedCount: number; // 0..4
  completedAll: boolean;
  correctQuestionIds: string[];
  wrongQuestionIds: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RankedParticipant extends ParticipantRecord {
  rank: number;
}

export interface AnswerOutcome {
  question: Question;
  selectedIndex: number;
  isCorrect: boolean;
}

export interface QuestionStatRecord {
  questionId: string;
  subject: SubjectKey;
  questionNumber: number;
  correctCount: number;
  wrongCount: number;
  totalAttempts: number;
}

export interface QuestionAnalyticsItem {
  question: Question;
  correctCount: number;
  wrongCount: number;
  totalAttempts: number;
  wrongRate: number; // 0..100
  correctRate: number; // 0..100
}
