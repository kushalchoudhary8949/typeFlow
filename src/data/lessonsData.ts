export interface LessonModule {
  id: string;
  number: string;
  title: string;
  level: 'Foundation' | 'Core Rows' | 'Numbers & Shift' | 'Fluency';
  durationMinutes: number;
  keysIntroduced: string[];
  objective: string;
  coachingNote: string;
  drillText: string;
}

export interface KeyboardKeySpec {
  label: string;
  secondary?: string;
  finger:
    | 'left-pinky'
    | 'left-ring'
    | 'left-middle'
    | 'left-index'
    | 'right-index'
    | 'right-middle'
    | 'right-ring'
    | 'right-pinky'
    | 'thumb';
  widthClass?: string;
  isHomeBump?: boolean;
}

export const FINGER_LEGEND: Array<{
  finger: KeyboardKeySpec['finger'];
  label: string;
  colorClass: string;
  dotClass: string;
}> = [
  { finger: 'left-pinky', label: 'Left Pinky', colorClass: 'border-[#c084fc]/50 text-[#e9d5ff]', dotClass: 'bg-[#c084fc]' },
  { finger: 'left-ring', label: 'Left Ring', colorClass: 'border-[#60a5fa]/50 text-[#dbeafe]', dotClass: 'bg-[#60a5fa]' },
  { finger: 'left-middle', label: 'Left Middle', colorClass: 'border-[#34d399]/50 text-[#d1fae5]', dotClass: 'bg-[#34d399]' },
  { finger: 'left-index', label: 'Left Index', colorClass: 'border-[#e2b714]/60 text-[#fef08a]', dotClass: 'bg-[#e2b714]' },
  { finger: 'right-index', label: 'Right Index', colorClass: 'border-[#fbbf24]/60 text-[#fde68a]', dotClass: 'bg-[#fbbf24]' },
  { finger: 'right-middle', label: 'Right Middle', colorClass: 'border-[#2dd4bf]/50 text-[#ccfbf1]', dotClass: 'bg-[#2dd4bf]' },
  { finger: 'right-ring', label: 'Right Ring', colorClass: 'border-[#38bdf8]/50 text-[#e0f2fe]', dotClass: 'bg-[#38bdf8]' },
  { finger: 'right-pinky', label: 'Right Pinky', colorClass: 'border-[#f472b6]/50 text-[#fce7f3]', dotClass: 'bg-[#f472b6]' },
  { finger: 'thumb', label: 'Thumbs (Space)', colorClass: 'border-[#9ea0a6]/50 text-[#d1d0c5]', dotClass: 'bg-[#9ea0a6]' },
];

export const KEYBOARD_ROWS: KeyboardKeySpec[][] = [
  [
    { label: '`', secondary: '~', finger: 'left-pinky' },
    { label: '1', secondary: '!', finger: 'left-pinky' },
    { label: '2', secondary: '@', finger: 'left-ring' },
    { label: '3', secondary: '#', finger: 'left-middle' },
    { label: '4', secondary: '$', finger: 'left-index' },
    { label: '5', secondary: '%', finger: 'left-index' },
    { label: '6', secondary: '^', finger: 'right-index' },
    { label: '7', secondary: '&', finger: 'right-index' },
    { label: '8', secondary: '*', finger: 'right-middle' },
    { label: '9', secondary: '(', finger: 'right-ring' },
    { label: '0', secondary: ')', finger: 'right-pinky' },
    { label: '-', secondary: '_', finger: 'right-pinky' },
    { label: '=', secondary: '+', finger: 'right-pinky' },
  ],
  [
    { label: 'Q', finger: 'left-pinky' },
    { label: 'W', finger: 'left-ring' },
    { label: 'E', finger: 'left-middle' },
    { label: 'R', finger: 'left-index' },
    { label: 'T', finger: 'left-index' },
    { label: 'Y', finger: 'right-index' },
    { label: 'U', finger: 'right-index' },
    { label: 'I', finger: 'right-middle' },
    { label: 'O', finger: 'right-ring' },
    { label: 'P', finger: 'right-pinky' },
    { label: '[', secondary: '{', finger: 'right-pinky' },
    { label: ']', secondary: '}', finger: 'right-pinky' },
    { label: '\\', secondary: '|', finger: 'right-pinky' },
  ],
  [
    { label: 'A', finger: 'left-pinky' },
    { label: 'S', finger: 'left-ring' },
    { label: 'D', finger: 'left-middle' },
    { label: 'F', finger: 'left-index', isHomeBump: true },
    { label: 'G', finger: 'left-index' },
    { label: 'H', finger: 'right-index' },
    { label: 'J', finger: 'right-index', isHomeBump: true },
    { label: 'K', finger: 'right-middle' },
    { label: 'L', finger: 'right-ring' },
    { label: ';', secondary: ':', finger: 'right-pinky' },
    { label: "'", secondary: '"', finger: 'right-pinky' },
  ],
  [
    { label: 'Z', finger: 'left-pinky' },
    { label: 'X', finger: 'left-ring' },
    { label: 'C', finger: 'left-middle' },
    { label: 'V', finger: 'left-index' },
    { label: 'B', finger: 'left-index' },
    { label: 'N', finger: 'right-index' },
    { label: 'M', finger: 'right-index' },
    { label: ',', secondary: '<', finger: 'right-middle' },
    { label: '.', secondary: '>', finger: 'right-ring' },
    { label: '/', secondary: '?', finger: 'right-pinky' },
  ],
];

export const TYPING_LESSONS: LessonModule[] = [
  {
    id: 'lesson-1-home-anchor',
    number: 'Lesson 01',
    title: 'Home Row Anchoring (F, J, D, K, S, L, A, ;)',
    level: 'Foundation',
    durationMinutes: 5,
    keysIntroduced: ['A', 'S', 'D', 'F', 'J', 'K', 'L', ';'],
    objective: 'Build tactile awareness of the eight home keys without looking down.',
    coachingNote:
      'Before typing a single letter, close your eyes and feel the raised bars on F and J with your index fingers. Keep your elbows near your ribs and wrists neutral.',
    drillText: 'ff jj ff jj df jk sd kl as l; fjdk slaj asdf jkl; dad sad lad ask flask fall hall salad',
  },
  {
    id: 'lesson-2-center-reach',
    number: 'Lesson 02',
    title: 'Index Finger Center Columns (G and H)',
    level: 'Foundation',
    durationMinutes: 6,
    keysIntroduced: ['G', 'H'],
    objective: 'Reach laterally with both index fingers while keeping ring and pinky fingers stationary.',
    coachingNote:
      'Only your index finger moves inward to G or H; immediately slide back to F or J once the key registers.',
    drillText: 'fg jh fg jh glad half dash flash hash gash shag flag hall shall glass dasher',
  },
  {
    id: 'lesson-3-top-row-vowels',
    number: 'Lesson 03',
    title: 'Top Row Vowels & Core Consonants (E, I, R, U, T, Y)',
    level: 'Core Rows',
    durationMinutes: 8,
    keysIntroduced: ['E', 'R', 'T', 'Y', 'U', 'I'],
    objective: 'Extend middle and index fingers upward smoothly without shifting the whole hand.',
    coachingNote:
      'Notice the slight diagonal stagger on QWERTY keyboards: reaching up from D to E angles slightly left, while K to I angles slightly left as well.',
    drillText: 'de ki fr ju ft jy true fire tire rule kite side ride tree free duty yet try',
  },
  {
    id: 'lesson-4-outer-top-row',
    number: 'Lesson 04',
    title: 'Outer Top Row Completion (Q, W, O, P)',
    level: 'Core Rows',
    durationMinutes: 8,
    keysIntroduced: ['Q', 'W', 'O', 'P'],
    objective: 'Strengthen ring and pinky upward reaches on both hands.',
    coachingNote:
      'Ring and pinky fingers naturally share tendons. Lift gently rather than striking forcefully, and avoid curling your unused fingers inward.',
    drillText: 'aq sw lo ;p quit slow wood pool rope hope power flower quiet proud quality work',
  },
  {
    id: 'lesson-5-bottom-row',
    number: 'Lesson 05',
    title: 'Bottom Row Mastery (Z, X, C, V, B, N, M)',
    level: 'Core Rows',
    durationMinutes: 10,
    keysIntroduced: ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
    objective: 'Coordinate downward curls accurately without losing home-row orientation.',
    coachingNote:
      'Downward reaches feel tighter than upward ones. Keep your palms slightly elevated so your fingers can curl comfortably toward C, V, N, and M.',
    drillText: 'az sx dc fv fb jn jm zero exact voice brave name moon cabin move bench zone calm',
  },
  {
    id: 'lesson-6-shift-punctuation',
    number: 'Lesson 06',
    title: 'Opposite Shift & Everyday Punctuation',
    level: 'Numbers & Shift',
    durationMinutes: 10,
    keysIntroduced: ['Shift', ',', '.', '?', "'", '"'],
    objective: 'Automate opposite-hand Shift capitalization and fluid punctuation endings.',
    coachingNote:
      'Never press Shift and the letter with the same hand. Hold Shift briefly, tap the letter cleanly, then release Shift.',
    drillText: 'Wait, is Nora coming? Yes, David and Claire arrived on Tuesday. "Let\'s start now," she said.',
  },
  {
    id: 'lesson-7-numbers-symbols',
    number: 'Lesson 07',
    title: 'Top Number Row & Common Symbols',
    level: 'Numbers & Shift',
    durationMinutes: 10,
    keysIntroduced: ['1-0', '-', '=', '(', ')'],
    objective: 'Type dates, times, measurements, and basic code delimiters without visual peeking.',
    coachingNote:
      'Many typists who reach 70 WPM on prose still drop to 20 WPM on numbers. Treat the number row as an intentional two-row reach from the home row.',
    drillText: 'Session #14 at 09:30 on 2026-11-23 achieved 68 WPM (98.4% accuracy) across 340 chars.',
  },
  {
    id: 'lesson-8-rhythm-fluency',
    number: 'Lesson 08',
    title: 'Rhythm, Lookahead & Fluency Integration',
    level: 'Fluency',
    durationMinutes: 12,
    keysIntroduced: ['Full Keyboard'],
    objective: 'Unite all rows into steady, uninterrupted prose with 97%+ accuracy.',
    coachingNote:
      'Read at least one word ahead of your active cursor. Smooth, unhurried transitions between words always beat frantic bursts followed by Backspace.',
    drillText: 'Consistent touch typing removes friction between thought and text. Practice ten focused minutes daily, prioritize accuracy above 97 percent, and let speed develop steadily.',
  },
];
