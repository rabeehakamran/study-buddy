/** Choices for the profile's class / board / stream. "Other" lets the student type her own. */

export const GRADES = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9 (Matric)',
  'Class 10 (Matric)',
  'Class 11 (1st year)',
  'Class 12 (2nd year)',
  'O Level',
  'AS Level',
  'A Level (A2)',
  'University',
];

export const BOARDS = [
  'Federal Board (FBISE)',
  'Punjab Board (BISE)',
  'Sindh Board',
  'KPK Board',
  'Balochistan Board',
  'Aga Khan Board (AKU-EB)',
  'Cambridge (CAIE)',
  'Pearson Edexcel',
];

export const STREAMS = ['Science', 'Pre-Medical', 'Pre-Engineering', 'ICS (Computer Science)', 'Commerce (I.Com)', 'Arts / Humanities', 'General Science'];

/** Streams only make sense from class 9 up (not for O Level/university, where subjects are picked individually). */
export const gradeHasStream = (grade: string | null) => !!grade && /class (9|10|11|12)/i.test(grade);

export const OTHER = '__other__';

/** "Class 12 (2nd year) · Pre-Medical · Federal Board (FBISE)" */
export function levelLabel(p: { grade: string | null; board: string | null; stream: string | null } | null): string {
  if (!p) return '';
  return [p.grade, p.stream, p.board].filter(Boolean).join(' · ');
}
