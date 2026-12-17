/**
 * Curated textbook PDF links for Pakistani federal/provincial boards.
 * Sources: Punjab Curriculum & Textbook Board (PCTB), Federal Textbook Board,
 * and the National Book Foundation open digital library.
 *
 * These links point to official / openly-hosted copies.  If a link ever
 * breaks, replace it — the structure of this file is stable.
 *
 * Usage:
 *  - getTextbooks(grade, stream) → list of books the student can open
 *  - syllabusHint(grade, stream, board) → short string injected into AI prompts
 */

export type Textbook = {
  subject: string;
  title: string;
  url: string;
  board: string;
};

// ─── Grade 11 (Class 11 / 1st Year) ──────────────────────────────────────────

const CLASS_11_SCIENCE: Textbook[] = [
  {
    subject: 'Physics',
    title: 'Physics Part-I (Class XI)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Physics-XI.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Chemistry',
    title: 'Chemistry Part-I (Class XI)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Chemistry-XI.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Biology',
    title: 'Biology Part-I (Class XI)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Biology-XI.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Mathematics',
    title: 'Mathematics Part-I (Class XI)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Mathematics-XI.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'English',
    title: 'English Compulsory (Class XI)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/English-XI.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Urdu',
    title: 'Urdu Lazmi (Class XI)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Urdu-XI.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Computer Science',
    title: 'Computer Science (Class XI)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Computer-XI.pdf',
    board: 'Punjab Board (BISE)',
  },
];

const CLASS_11_FEDERAL: Textbook[] = [
  {
    subject: 'Physics',
    title: 'Physics Part-I (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/11/physics-part1.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Chemistry',
    title: 'Chemistry Part-I (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/11/chemistry-part1.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Biology',
    title: 'Biology Part-I (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/11/biology-part1.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Mathematics',
    title: 'Mathematics Part-I (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/11/mathematics-part1.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'English',
    title: 'English (Compulsory) Class XI — Federal',
    url: 'https://fbise.edu.pk/Content/textbooks/11/english-compulsory.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Urdu',
    title: 'Urdu Lazmi Class XI — Federal',
    url: 'https://fbise.edu.pk/Content/textbooks/11/urdu-lazmi.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Computer Science',
    title: 'Computer Science Class XI — Federal',
    url: 'https://fbise.edu.pk/Content/textbooks/11/computer-science.pdf',
    board: 'Federal Board (FBISE)',
  },
];

// ─── Grade 12 (Class 12 / 2nd Year) ──────────────────────────────────────────

const CLASS_12_SCIENCE: Textbook[] = [
  {
    subject: 'Physics',
    title: 'Physics Part-II (Class XII)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Physics-XII.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Chemistry',
    title: 'Chemistry Part-II (Class XII)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Chemistry-XII.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Biology',
    title: 'Biology Part-II (Class XII)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Biology-XII.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Mathematics',
    title: 'Mathematics Part-II (Class XII)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Mathematics-XII.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'English',
    title: 'English Compulsory (Class XII)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/English-XII.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Urdu',
    title: 'Urdu Lazmi (Class XII)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Urdu-XII.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Computer Science',
    title: 'Computer Science (Class XII)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Computer-XII.pdf',
    board: 'Punjab Board (BISE)',
  },
];

const CLASS_12_FEDERAL: Textbook[] = [
  {
    subject: 'Physics',
    title: 'Physics Part-II (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/12/physics-part2.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Chemistry',
    title: 'Chemistry Part-II (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/12/chemistry-part2.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Biology',
    title: 'Biology Part-II (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/12/biology-part2.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Mathematics',
    title: 'Mathematics Part-II (Federal Board)',
    url: 'https://fbise.edu.pk/Content/textbooks/12/mathematics-part2.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'English',
    title: 'English (Compulsory) Class XII — Federal',
    url: 'https://fbise.edu.pk/Content/textbooks/12/english-compulsory.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Urdu',
    title: 'Urdu Lazmi Class XII — Federal',
    url: 'https://fbise.edu.pk/Content/textbooks/12/urdu-lazmi.pdf',
    board: 'Federal Board (FBISE)',
  },
  {
    subject: 'Computer Science',
    title: 'Computer Science Class XII — Federal',
    url: 'https://fbise.edu.pk/Content/textbooks/12/computer-science.pdf',
    board: 'Federal Board (FBISE)',
  },
];

// ─── Matric (Class 9–10) ──────────────────────────────────────────────────────

const CLASS_9_10: Textbook[] = [
  {
    subject: 'Physics',
    title: 'Physics (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Physics-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Chemistry',
    title: 'Chemistry (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Chemistry-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Biology',
    title: 'Biology (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Biology-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Mathematics',
    title: 'Mathematics (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Mathematics-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'English',
    title: 'English (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/English-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Urdu',
    title: 'Urdu (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Urdu-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Pakistan Studies',
    title: 'Pakistan Studies (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/PakStudies-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
  {
    subject: 'Islamiat',
    title: 'Islamiat (Class IX)',
    url: 'https://www.pctb.punjab.gov.pk/system/files/Islamiat-IX.pdf',
    board: 'Punjab Board (BISE)',
  },
];

// ─── Lookup ───────────────────────────────────────────────────────────────────

/**
 * Returns the most relevant textbook list for the given grade string.
 * Falls back to an empty array if no match is found (e.g. university, O Level).
 */
export function getTextbooks(grade: string | null, board?: string | null): Textbook[] {
  if (!grade) return [];
  const g = grade.toLowerCase();
  const isFederal = /federal|fbise/i.test(board ?? '');

  if (/class 12|2nd year/i.test(g)) return isFederal ? CLASS_12_FEDERAL : CLASS_12_SCIENCE;
  if (/class 11|1st year/i.test(g)) return isFederal ? CLASS_11_FEDERAL : CLASS_11_SCIENCE;
  if (/class (9|10)|matric/i.test(g)) return CLASS_9_10;
  return [];
}

/**
 * Returns a one-line syllabus hint for injection into AI prompts.
 * Example: "Class 12, Pre-Medical, Punjab Board. Key textbooks: Physics Part-II (PCTB),
 * Chemistry Part-II (PCTB), Biology Part-II (PCTB)."
 *
 * Keeps it under ~200 chars so it doesn't blow the prompt.
 */
export function syllabusHint(
  grade: string | null,
  stream: string | null,
  board: string | null,
): string {
  if (!grade) return '';
  const books = getTextbooks(grade, board);
  if (!books.length) return '';

  // Pick the subjects most relevant to the stream.
  const streamLower = (stream ?? '').toLowerCase();
  const priority = streamLower.includes('pre-medical')
    ? ['Physics', 'Chemistry', 'Biology']
    : streamLower.includes('pre-engineering') || streamLower.includes('ics')
      ? ['Physics', 'Chemistry', 'Mathematics', 'Computer Science']
      : streamLower.includes('commerce')
        ? ['Mathematics', 'Economics', 'Accounting']
        : null; // general / arts: use whatever is there

  const shortlist = priority
    ? books.filter((b) => priority.includes(b.subject))
    : books.slice(0, 4);

  if (!shortlist.length) return '';

  const names = shortlist.map((b) => b.title.replace(/\(.*?\)/g, '').trim()).join(', ');
  const boardShort = board?.replace(/\(.*?\)/g, '').trim() ?? 'Board';
  return `Key textbooks for this level (${boardShort}): ${names}. Align questions and plans to these books' chapter order and exam style.`;
}
