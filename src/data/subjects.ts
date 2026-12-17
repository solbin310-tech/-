import type { SubjectKey, SubjectMeta } from '../types/quiz';

export const SUBJECTS: SubjectMeta[] = [
  {
    key: 'korean',
    name: '국어',
    subtitle: '현대시 · 고전소설 · 중세국어 · 보고서',
    imagePath: '/src/assets/images/subject_korean_1797377195230.jpg',
    accentText: 'text-rose-700',
    accentBg: 'bg-rose-700',
    accentSoftBg: 'bg-rose-50',
    accentBorder: 'border-rose-200',
    scoreField: 'koreanScore',
  },
  {
    key: 'math',
    name: '수학',
    subtitle: '도형의 방정식 · 집합과 명제 · 함수',
    imagePath: '/src/assets/images/subject_math_1797377196247.jpg',
    accentText: 'text-blue-700',
    accentBg: 'bg-blue-700',
    accentSoftBg: 'bg-blue-50',
    accentBorder: 'border-blue-200',
    scoreField: 'mathScore',
  },
  {
    key: 'social',
    name: '사회',
    subtitle: '시장경제 · 금융생활 · 지속가능발전',
    imagePath: '/src/assets/images/subject_social_1797377196649.jpg',
    accentText: 'text-amber-700',
    accentBg: 'bg-amber-700',
    accentSoftBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    scoreField: 'socialScore',
  },
  {
    key: 'science',
    name: '과학',
    subtitle: '산과 염기 · 진화 · 지구환경 · 에너지',
    imagePath: '/src/assets/images/subject_science_1797377197671.jpg',
    accentText: 'text-teal-700',
    accentBg: 'bg-teal-700',
    accentSoftBg: 'bg-teal-50',
    accentBorder: 'border-teal-200',
    scoreField: 'scienceScore',
  },
];

export const SUBJECT_MAP: Record<SubjectKey, SubjectMeta> = {
  korean: SUBJECTS[0],
  math: SUBJECTS[1],
  social: SUBJECTS[2],
  science: SUBJECTS[3],
};

export const QUESTIONS_PER_QUIZ = 10;
export const POINTS_PER_QUESTION = 10;
export const MAX_SUBJECT_SCORE = QUESTIONS_PER_QUIZ * POINTS_PER_QUESTION;
export const MAX_TOTAL_SCORE = MAX_SUBJECT_SCORE * SUBJECTS.length;
