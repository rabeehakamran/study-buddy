/**
 * Textbook links for Pakistani boards — Class 9 through 12.
 *
 * All URLs point to ilmkidunya.com landing pages (per-subject book viewer),
 * which are stable, load without login, and have chapter-by-chapter PDFs.
 * Pattern: https://www.ilmkidunya.com/{11th|12th|9th|10th}-class/books/{subject}-{board}-board
 *
 * Usage:
 *   getTextbooks(grade, board) → books to show the student
 *   syllabusHint(grade, stream, board) → short string for AI prompts
 */

export type Textbook = {
  subject: string;
  title: string;
  url: string;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const ik = (cls: string, subject: string, board: string) =>
  `https://www.ilmkidunya.com/${cls}-class/books/${subject}-${board}-board`;

// ─── Class 11 — Punjab Board ──────────────────────────────────────────────────

const CLASS_11_PUNJAB: Textbook[] = [
  { subject: 'Physics',          title: 'Physics Part-I',          url: ik('11th', 'physics',          'punjab') },
  { subject: 'Chemistry',        title: 'Chemistry Part-I',        url: ik('11th', 'chemistry',        'punjab') },
  { subject: 'Biology',          title: 'Biology Part-I',          url: ik('11th', 'biology',          'punjab') },
  { subject: 'Mathematics',      title: 'Mathematics Part-I',      url: ik('11th', 'math',             'punjab') },
  { subject: 'Computer Science', title: 'Computer Science',        url: ik('11th', 'computer-science', 'punjab') },
  { subject: 'English',          title: 'English',                 url: ik('11th', 'english',          'punjab') },
  { subject: 'Urdu',             title: 'Urdu Lazmi',              url: ik('11th', 'urdu',             'punjab') },
  { subject: 'Statistics',       title: 'Statistics',              url: ik('11th', 'statistics',       'punjab') },
];

// ─── Class 11 — Federal Board ────────────────────────────────────────────────

const CLASS_11_FEDERAL: Textbook[] = [
  { subject: 'Physics',          title: 'Physics Part-I (Federal)',    url: ik('11th', 'physics',          'federal') },
  { subject: 'Chemistry',        title: 'Chemistry Part-I (Federal)',  url: ik('11th', 'chemistry',        'federal') },
  { subject: 'Biology',          title: 'Biology Part-I (Federal)',    url: ik('11th', 'biology',          'federal') },
  { subject: 'Mathematics',      title: 'Mathematics Part-I (Federal)',url: ik('11th', 'math',             'federal') },
  { subject: 'Computer Science', title: 'Computer Science (Federal)',  url: ik('11th', 'computer-science', 'federal') },
  { subject: 'English',          title: 'English (Federal)',           url: ik('11th', 'english',          'federal') },
  { subject: 'Urdu',             title: 'Urdu Lazmi (Federal)',        url: ik('11th', 'urdu',             'federal') },
];

// ─── Class 12 — Punjab Board ──────────────────────────────────────────────────

const CLASS_12_PUNJAB: Textbook[] = [
  { subject: 'Physics',          title: 'Physics Part-II',          url: ik('12th', 'physics',          'punjab') },
  { subject: 'Chemistry',        title: 'Chemistry Part-II',        url: ik('12th', 'chemistry',        'punjab') },
  { subject: 'Biology',          title: 'Biology Part-II',          url: ik('12th', 'biology',          'punjab') },
  { subject: 'Mathematics',      title: 'Mathematics Part-II',      url: ik('12th', 'math',             'punjab') },
  { subject: 'Computer Science', title: 'Computer Science',         url: ik('12th', 'computer-science', 'punjab') },
  { subject: 'English',          title: 'English',                  url: ik('12th', 'english',          'punjab') },
  { subject: 'Urdu',             title: 'Urdu Lazmi',               url: ik('12th', 'urdu',             'punjab') },
  { subject: 'Statistics',       title: 'Statistics',               url: ik('12th', 'statistics',       'punjab') },
];

// ─── Class 12 — Federal Board ────────────────────────────────────────────────

const CLASS_12_FEDERAL: Textbook[] = [
  { subject: 'Physics',          title: 'Physics Part-II (Federal)',    url: ik('12th', 'physics',          'federal') },
  { subject: 'Chemistry',        title: 'Chemistry Part-II (Federal)',  url: ik('12th', 'chemistry',        'federal') },
  { subject: 'Biology',          title: 'Biology Part-II (Federal)',    url: ik('12th', 'biology',          'federal') },
  { subject: 'Mathematics',      title: 'Mathematics Part-II (Federal)',url: ik('12th', 'math',             'federal') },
  { subject: 'Computer Science', title: 'Computer Science (Federal)',   url: ik('12th', 'computer-science', 'federal') },
  { subject: 'English',          title: 'English (Federal)',            url: ik('12th', 'english',          'federal') },
  { subject: 'Urdu',             title: 'Urdu Lazmi (Federal)',         url: ik('12th', 'urdu',             'federal') },
];

// ─── Class 9 & 10 — Punjab Board ─────────────────────────────────────────────

const CLASS_9_PUNJAB: Textbook[] = [
  { subject: 'Physics',          title: 'Physics (Class 9)',          url: ik('9th', 'physics',          'punjab') },
  { subject: 'Chemistry',        title: 'Chemistry (Class 9)',        url: ik('9th', 'chemistry',        'punjab') },
  { subject: 'Biology',          title: 'Biology (Class 9)',          url: ik('9th', 'biology',          'punjab') },
  { subject: 'Mathematics',      title: 'Mathematics (Class 9)',      url: ik('9th', 'math',             'punjab') },
  { subject: 'Computer Science', title: 'Computer Science (Class 9)', url: ik('9th', 'computer-science', 'punjab') },
  { subject: 'English',          title: 'English (Class 9)',          url: ik('9th', 'english',          'punjab') },
  { subject: 'Urdu',             title: 'Urdu (Class 9)',             url: ik('9th', 'urdu',             'punjab') },
  { subject: 'Pakistan Studies', title: 'Pakistan Studies (Class 9)', url: ik('9th', 'pak-studies',      'punjab') },
  { subject: 'Islamiat',         title: 'Islamiat (Class 9)',         url: ik('9th', 'islamiat',         'punjab') },
];

const CLASS_10_PUNJAB: Textbook[] = [
  { subject: 'Physics',          title: 'Physics (Class 10)',          url: ik('10th', 'physics',          'punjab') },
  { subject: 'Chemistry',        title: 'Chemistry (Class 10)',        url: ik('10th', 'chemistry',        'punjab') },
  { subject: 'Biology',          title: 'Biology (Class 10)',          url: ik('10th', 'biology',          'punjab') },
  { subject: 'Mathematics',      title: 'Mathematics (Class 10)',      url: ik('10th', 'math',             'punjab') },
  { subject: 'Computer Science', title: 'Computer Science (Class 10)', url: ik('10th', 'computer-science', 'punjab') },
  { subject: 'English',          title: 'English (Class 10)',          url: ik('10th', 'english',          'punjab') },
  { subject: 'Urdu',             title: 'Urdu (Class 10)',             url: ik('10th', 'urdu',             'punjab') },
  { subject: 'Pakistan Studies', title: 'Pakistan Studies (Class 10)', url: ik('10th', 'pak-studies',      'punjab') },
  { subject: 'Islamiat',         title: 'Islamiat (Class 10)',         url: ik('10th', 'islamiat',         'punjab') },
];

// ─── Lookup ───────────────────────────────────────────────────────────────────

/**
 * Returns the relevant textbook list for the given grade and board.
 * Returns an empty array when no match exists (e.g. O Level, University).
 */
export function getTextbooks(grade: string | null, board?: string | null): Textbook[] {
  if (!grade) return [];
  const g = grade.toLowerCase();
  const isFederal = /federal|fbise/i.test(board ?? '');

  if (/class 12|2nd year/i.test(g))  return isFederal ? CLASS_12_FEDERAL : CLASS_12_PUNJAB;
  if (/class 11|1st year/i.test(g))  return isFederal ? CLASS_11_FEDERAL : CLASS_11_PUNJAB;
  if (/class 10|matric.*10|ssc.*2/i.test(g)) return CLASS_10_PUNJAB;
  if (/class 9|matric.*9|ssc.*1/i.test(g))   return CLASS_9_PUNJAB;
  return [];
}

/**
 * Short syllabus hint injected into AI prompts.
 * Lists the most relevant subjects for the student's stream.
 */
export function syllabusHint(
  grade: string | null,
  stream: string | null,
  board: string | null,
): string {
  if (!grade) return '';
  const books = getTextbooks(grade, board);
  if (!books.length) return '';

  const streamLower = (stream ?? '').toLowerCase();
  const priority = streamLower.includes('pre-medical')
    ? ['Physics', 'Chemistry', 'Biology']
    : streamLower.includes('pre-engineering')
      ? ['Physics', 'Chemistry', 'Mathematics']
      : streamLower.includes('ics') || streamLower.includes('computer')
        ? ['Physics', 'Mathematics', 'Computer Science']
        : streamLower.includes('commerce')
          ? ['Mathematics', 'Statistics', 'Principles of Accounting']
          : null;

  const shortlist = priority
    ? books.filter((b) => priority.includes(b.subject))
    : books.slice(0, 4);

  if (!shortlist.length) return '';

  const boardShort = board?.replace(/\(.*?\)/g, '').trim() ?? 'Board';
  const names = shortlist.map((b) => b.title.replace(/\(.*?\)/g, '').trim()).join(', ');
  return `Key textbooks for this level (${boardShort}): ${names}. Align questions and plans to these books' chapter order and exam style.`;
}
