import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { SUBJECT_MAP } from '../data/subjects';
import type {
  AnswerOutcome,
  ParticipantRecord,
  ParticipantRole,
  RankedParticipant,
  SubjectKey,
} from '../types/quiz';

const PARTICIPANTS_COLLECTION = 'participants';
const MAX_PARTICIPANTS_FETCH = 500;

function utf8ToHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function buildParticipantDocId(
  role: ParticipantRole,
  studentId: string,
  name: string,
): string {
  const cleanName = name.trim().replace(/\s+/g, '');
  const cleanStudentId = studentId.trim();

  if (role === 'student' && cleanStudentId === '0000') {
    return `local_test_0000_${Date.now()}`;
  }

  if (role === 'student') {
    if (/^[a-zA-Z0-9_-]+$/.test(cleanStudentId)) {
      return `student_${cleanStudentId}`.slice(0, 120);
    }
    return `student_h_${utf8ToHex(cleanStudentId)}`.slice(0, 120);
  }

  return `teacher_${utf8ToHex(cleanName)}`.slice(0, 120);
}

export interface LoginResult {
  status: 'ok' | 'duplicate' | 'invalid';
  message?: string;
  participant?: ParticipantRecord;
}

export async function loginOrRegisterParticipant(
  role: ParticipantRole,
  rawStudentId: string,
  rawName: string,
): Promise<LoginResult> {
  const name = rawName.trim().slice(0, 30);
  const studentId = role === 'student' ? rawStudentId.trim().slice(0, 20) : '';

  if (!name) {
    return { status: 'invalid', message: '이름을 입력해 주세요.' };
  }
  if (role === 'student' && !studentId) {
    return { status: 'invalid', message: '학번을 입력해 주세요.' };
  }

  const isTestAccount = role === 'student' && studentId === '0000';
  const docId = buildParticipantDocId(role, studentId, name);

  const newRecord: Omit<ParticipantRecord, 'id' | 'createdAt' | 'updatedAt'> = {
    role,
    studentId,
    name,
    isTestAccount,
    koreanScore: -1,
    mathScore: -1,
    socialScore: -1,
    scienceScore: -1,
    totalScore: 0,
    completedCount: 0,
    completedAll: false,
    correctQuestionIds: [],
    wrongQuestionIds: [],
  };

  // Test student ID '0000' runs strictly in-memory without saving any record to Firestore
  if (isTestAccount) {
    return {
      status: 'ok',
      participant: {
        id: docId,
        ...newRecord,
        createdAt: null,
        updatedAt: null,
      },
    };
  }

  const docRef = doc(db, PARTICIPANTS_COLLECTION, docId);
  const path = `${PARTICIPANTS_COLLECTION}/${docId}`;

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return {
        status: 'duplicate',
        message:
          role === 'student'
            ? `학번 '${studentId}'은(는) 이미 참여한 기록이 있어 다시 참여할 수 없습니다.`
            : `'${name}' 선생님은 이미 참여한 기록이 있어 다시 참여할 수 없습니다.`,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    await setDoc(docRef, {
      ...newRecord,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    status: 'ok',
    participant: {
      id: docId,
      ...newRecord,
      createdAt: null,
      updatedAt: null,
    },
  };
}

export function getSubjectScore(
  participant: ParticipantRecord,
  subject: SubjectKey,
): number {
  const field = SUBJECT_MAP[subject].scoreField;
  return participant[field];
}

export function getCompletedSubjects(participant: ParticipantRecord): SubjectKey[] {
  const keys: SubjectKey[] = [];
  if (participant.koreanScore >= 0) keys.push('korean');
  if (participant.mathScore >= 0) keys.push('math');
  if (participant.socialScore >= 0) keys.push('social');
  if (participant.scienceScore >= 0) keys.push('science');
  return keys;
}

export function getRemainingSubjects(participant: ParticipantRecord): SubjectKey[] {
  const all: SubjectKey[] = ['korean', 'math', 'social', 'science'];
  const completed = new Set(getCompletedSubjects(participant));
  return all.filter((key) => !completed.has(key));
}

export async function recordSubjectCompletion(
  participant: ParticipantRecord,
  subject: SubjectKey,
  outcomes: AnswerOutcome[],
): Promise<ParticipantRecord> {
  const score = outcomes.reduce((acc, item) => acc + (item.isCorrect ? 10 : 0), 0);
  const scoreField = SUBJECT_MAP[subject].scoreField;

  const updatedScores = {
    koreanScore: participant.koreanScore,
    mathScore: participant.mathScore,
    socialScore: participant.socialScore,
    scienceScore: participant.scienceScore,
    [scoreField]: score,
  };

  const completedCount = [
    updatedScores.koreanScore,
    updatedScores.mathScore,
    updatedScores.socialScore,
    updatedScores.scienceScore,
  ].filter((v) => v >= 0).length;

  const totalScore =
    (updatedScores.koreanScore >= 0 ? updatedScores.koreanScore : 0) +
    (updatedScores.mathScore >= 0 ? updatedScores.mathScore : 0) +
    (updatedScores.socialScore >= 0 ? updatedScores.socialScore : 0) +
    (updatedScores.scienceScore >= 0 ? updatedScores.scienceScore : 0);

  const completedAll = completedCount === 4;

  const newCorrectIds = outcomes
    .filter((o) => o.isCorrect)
    .map((o) => o.question.id);
  const newWrongIds = outcomes
    .filter((o) => !o.isCorrect)
    .map((o) => o.question.id);

  const correctQuestionIds = [
    ...(participant.correctQuestionIds ?? []),
    ...newCorrectIds,
  ].slice(0, 40);
  const wrongQuestionIds = [
    ...(participant.wrongQuestionIds ?? []),
    ...newWrongIds,
  ].slice(0, 40);

  // Never persist anything to Firestore for test student ID '0000'
  if (!participant.isTestAccount) {
    const participantPath = `${PARTICIPANTS_COLLECTION}/${participant.id}`;
    try {
      await updateDoc(doc(db, PARTICIPANTS_COLLECTION, participant.id), {
        [scoreField]: score,
        totalScore,
        completedCount,
        completedAll,
        correctQuestionIds,
        wrongQuestionIds,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, participantPath);
    }
  }

  return {
    ...participant,
    ...updatedScores,
    totalScore,
    completedCount,
    completedAll,
    correctQuestionIds,
    wrongQuestionIds,
  };
}

export function computeRankings(participants: ParticipantRecord[]): RankedParticipant[] {
  const sorted = [...participants].sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
    const aTime = a.updatedAt?.toMillis?.() ?? 0;
    const bTime = b.updatedAt?.toMillis?.() ?? 0;
    return aTime - bTime;
  });

  let currentRank = 1;
  return sorted.map((item, idx) => {
    if (idx > 0 && item.totalScore < sorted[idx - 1].totalScore) {
      currentRank = idx + 1;
    }
    return {
      ...item,
      rank: currentRank,
    };
  });
}

export async function fetchAllParticipants(): Promise<ParticipantRecord[]> {
  try {
    const q = query(
      collection(db, PARTICIPANTS_COLLECTION),
      where('totalScore', '>=', 0),
      orderBy('totalScore', 'desc'),
      limit(MAX_PARTICIPANTS_FETCH),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          role: data.role as ParticipantRole,
          studentId: String(data.studentId ?? ''),
          name: String(data.name ?? ''),
          isTestAccount: Boolean(data.isTestAccount),
          koreanScore: typeof data.koreanScore === 'number' ? data.koreanScore : -1,
          mathScore: typeof data.mathScore === 'number' ? data.mathScore : -1,
          socialScore: typeof data.socialScore === 'number' ? data.socialScore : -1,
          scienceScore: typeof data.scienceScore === 'number' ? data.scienceScore : -1,
          totalScore: typeof data.totalScore === 'number' ? data.totalScore : 0,
          completedCount: typeof data.completedCount === 'number' ? data.completedCount : 0,
          completedAll: Boolean(data.completedAll),
          correctQuestionIds: Array.isArray(data.correctQuestionIds)
            ? data.correctQuestionIds.filter((id): id is string => typeof id === 'string')
            : [],
          wrongQuestionIds: Array.isArray(data.wrongQuestionIds)
            ? data.wrongQuestionIds.filter((id): id is string => typeof id === 'string')
            : [],
          createdAt: data.createdAt ?? null,
          updatedAt: data.updatedAt ?? null,
        };
      })
      .filter((p) => !p.isTestAccount && p.studentId !== '0000');
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, PARTICIPANTS_COLLECTION);
  }
}
