export type PracticeCategorySlug = 'beginner' | 'intermediate' | 'advanced' | 'programming';

export interface PracticeExercise {
  id: string;
  category: PracticeCategorySlug;
  title: string;
  subtitle: string;
  focusKeys: string;
  instructions: string;
  targetWpm: number;
  targetAccuracy: number;
  text: string;
}

export interface PracticeCategoryMeta {
  slug: PracticeCategorySlug;
  title: string;
  shortLabel: string;
  description: string;
  recommendedFor: string;
}

export const PRACTICE_CATEGORIES: PracticeCategoryMeta[] = [
  {
    slug: 'beginner',
    title: 'Beginner Practice',
    shortLabel: 'Beginner',
    description:
      'Build reliable muscle memory from the home row outward with isolated hand drills, basic English words, and common letter pairs.',
    recommendedFor: 'New touch typists and anyone transitioning away from looking at the keyboard.',
  },
  {
    slug: 'intermediate',
    title: 'Intermediate Practice',
    shortLabel: 'Intermediate',
    description:
      'Strengthen flow across everyday vocabulary, full multi-clause sentences, shift-key capitalization, and standard punctuation.',
    recommendedFor: 'Typists comfortable with home row reaching between 30 and 55 WPM.',
  },
  {
    slug: 'advanced',
    title: 'Advanced Practice',
    shortLabel: 'Advanced',
    description:
      'Sustain accuracy across dense paragraphs, technical vocabulary, top-row numbers, special symbols, and awkward consonant clusters.',
    recommendedFor: 'Proficient writers, analysts, and students aiming above 65 WPM with 97%+ accuracy.',
  },
  {
    slug: 'programming',
    title: 'Developer Practice',
    shortLabel: 'Developer',
    description:
      'Master syntax-heavy typing in HTML, CSS, JavaScript, Python, Java, and SQL with authentic brackets, operators, and indentation.',
    recommendedFor: 'Software engineers, CS students, and data analysts working daily in code editors.',
  },
];

export const PRACTICE_EXERCISES: PracticeExercise[] = [
  // A. Beginner Practice
  {
    id: 'beg-home-row',
    category: 'beginner',
    title: 'Home Row Foundation',
    subtitle: 'Anchor your eight primary fingers on A S D F and J K L ;',
    focusKeys: 'A S D F G H J K L ;',
    instructions:
      'Rest your left index finger on F and right index finger on J using the raised tactile bumps. Keep your wrists hovering gently above the desk and return each finger to its home key after every stroke.',
    targetWpm: 25,
    targetAccuracy: 97,
    text: 'asdf jkl; fjdk slaj ghfj dksla; asdf jkl; dad sad lad fad ask flask fall glass half hall shall dash flash glad salad',
  },
  {
    id: 'beg-left-hand',
    category: 'beginner',
    title: 'Left-Hand Precision Drill',
    subtitle: 'Coordinate left pinky, ring, middle, and index reaches cleanly',
    focusKeys: 'Q W E R T A S D F G Z X C V B',
    instructions:
      'Many everyday English words cluster on the left side of QWERTY. Keep your left wrist steady rather than twisting your forearm, and tap each key with light, deliberate force.',
    targetWpm: 24,
    targetAccuracy: 96,
    text: 'we are fast cars after extra water creates great waves stars steer west read feed gear tree bear card gate',
  },
  {
    id: 'beg-right-hand',
    category: 'beginner',
    title: 'Right-Hand Precision Drill',
    subtitle: 'Develop even rhythm on right-hand vowels and consonants',
    focusKeys: 'Y U I O P H J K L N M',
    instructions:
      'Notice how many vowels sit under your right middle and ring fingers. Avoid letting your right pinky drift off the semicolon key when reaching up to P or O.',
    targetWpm: 24,
    targetAccuracy: 96,
    text: 'you join oil look moon noon pool lion hill milk loop hymn plum only jump pink pony minimum opinion union',
  },
  {
    id: 'beg-basic-words',
    category: 'beginner',
    title: 'Basic English Words',
    subtitle: 'Smooth spacebar thumb taps between short everyday words',
    focusKeys: 'All alphabet keys + Space',
    instructions:
      'Use your dominant thumb exclusively for the spacebar. Try reading one word ahead of what your fingers are typing so transitions feel continuous.',
    targetWpm: 30,
    targetAccuracy: 96,
    text: 'the sun is warm and the sky is blue we walk down the calm road to read a good book near the old oak tree by the lake',
  },
  {
    id: 'beg-letter-combos',
    category: 'beginner',
    title: 'Common Letter Combinations',
    subtitle: 'Build speed on frequent English bigrams like th, he, in, er, an',
    focusKeys: 'th, he, in, er, an, re, on, st',
    instructions:
      'Fast typing comes from recognizing common two- and three-letter patterns as single motions rather than isolated letters. Maintain an even tempo across every pair.',
    targetWpm: 32,
    targetAccuracy: 97,
    text: 'there then their other another gather father mother winter enter center lantern partner string strong stand start',
  },

  // B. Intermediate Practice
  {
    id: 'int-frequent-words',
    category: 'intermediate',
    title: 'Frequently Used Words',
    subtitle: 'High-frequency multi-syllable vocabulary used in daily work',
    focusKeys: 'Full alphabet + steady cadence',
    instructions:
      'Aim for minimal pauses between words. When you make a mistake, resist slamming Backspace frantically; correct cleanly and resume your rhythm.',
    targetWpm: 45,
    targetAccuracy: 96,
    text: 'always because before between change clear common control create design detail direct effort energy enough follow format future ground handle health history impact inform inside',
  },
  {
    id: 'int-longer-sentences',
    category: 'intermediate',
    title: 'Longer Structured Sentences',
    subtitle: 'Maintain consistency across complete multi-clause thoughts',
    focusKeys: 'Sentence pacing + comma transitions',
    instructions:
      'Read two or three words ahead while keeping your shoulders relaxed. Longer sentences test whether your accuracy holds past the first five seconds.',
    targetWpm: 48,
    targetAccuracy: 96,
    text: 'Developing steady keyboard habits saves hours every week when drafting reports or replying to teammates. When your eyes remain fixed on the screen, ideas flow directly into clear sentences without interruption.',
  },
  {
    id: 'int-capital-letters',
    category: 'intermediate',
    title: 'Capital Letters & Opposite Shift',
    subtitle: 'Practice using the opposite-hand Shift key for clean capitalization',
    focusKeys: 'Left Shift + Right Shift',
    instructions:
      'Always hold Shift with the pinky of the opposite hand from the letter you are capitalizing. For example, use Right Shift for capital A and Left Shift for capital J.',
    targetWpm: 42,
    targetAccuracy: 96,
    text: 'Alice and Benjamin visited London, Madrid, Ottawa, and Tokyo during October. Every Monday morning, Elena reviews Notes for Project Atlas with Marcus and Priya.',
  },
  {
    id: 'int-punctuation',
    category: 'intermediate',
    title: 'Punctuation Practice',
    subtitle: 'Fluidly type commas, periods, apostrophes, quotes, and colons',
    focusKeys: ', . ; : \' " ? ! ( )',
    instructions:
      'Punctuation slows many intermediate typists down because pinky reaches feel unfamiliar. Slow down slightly before punctuation marks to hit them cleanly on the first try.',
    targetWpm: 40,
    targetAccuracy: 95,
    text: '"Wait," he asked, "didn\'t we schedule three sessions: Tuesday (9:30), Thursday (1:15), and Friday?" Yes! Keep notes tidy; accuracy matters.',
  },

  // C. Advanced Practice
  {
    id: 'adv-long-paragraphs',
    category: 'advanced',
    title: 'Long Editorial Paragraphs',
    subtitle: 'Endurance and rhythm across dense, multi-sentence prose',
    focusKeys: 'Endurance + low error variance',
    instructions:
      'Keep your breathing steady across the entire paragraph. Focus on keeping your consistency score high rather than sprinting on easy words and stalling on hard ones.',
    targetWpm: 65,
    targetAccuracy: 97,
    text: 'Precision at high typing speeds emerges from calm neurological economy rather than brute muscular effort. Experienced typists keep their fingers hovering just millimeters above the keycaps, minimizing vertical travel and eliminating wasted lateral wrist sweeps. Over weeks of deliberate measurement, micro-hesitations disappear, allowing complex arguments and technical explanations to materialize on screen almost as quickly as they are formulated.',
  },
  {
    id: 'adv-tech-terminology',
    category: 'advanced',
    title: 'Programming & Systems Terminology',
    subtitle: 'Master technical nouns and multi-syllable engineering vocabulary',
    focusKeys: 'Complex syllables + right/left alternation',
    instructions:
      'Technical documentation introduces uncommon letter sequences. Read unfamiliar words syllable by syllable so your fingers do not tangle on suffixes.',
    targetWpm: 60,
    targetAccuracy: 96,
    text: 'asynchronous serialization idempotency middleware authentication polymorphism concurrency encapsulation deterministic orchestration telemetry latency throughput refactoring observability virtualization',
  },
  {
    id: 'adv-numbers-symbols',
    category: 'advanced',
    title: 'Numbers & Symbols Drill',
    subtitle: 'Build confidence on the top number row and shifted symbols',
    focusKeys: '0-9 ! @ # $ % ^ & * ( ) - _ = +',
    instructions:
      'Anchor your index fingers lightly so you can return immediately to F and J after reaching up to the number row. Never guess shifted symbols—learn their exact pairings.',
    targetWpm: 45,
    targetAccuracy: 95,
    text: 'Ticket #4920: latency dropped 38.4% (from 240ms to 148ms) @ 99.95% uptime! Fee = $12.50 + 8% tax; ref_id=8472-A9.',
  },
  {
    id: 'adv-difficult-combos',
    category: 'advanced',
    title: 'Difficult Word Combinations',
    subtitle: 'Same-finger bigrams, double letters, and awkward outer-column words',
    focusKeys: 'Outer columns + same-finger sequences',
    instructions:
      'Words like "minimum", "pumpkin", "stewardesses", and "jazz" force repeated use of weak fingers or adjacent columns. Prioritize zero errors over speed here.',
    targetWpm: 52,
    targetAccuracy: 96,
    text: 'minimum vacuum rhythm awkward puzzle sphinx stewardesses lollipop pumpkin zephyr quizzical jazz buzzard twelfth',
  },

  // D. Developer Practice
  {
    id: 'dev-html',
    category: 'programming',
    title: 'HTML5 Semantic Markup',
    subtitle: 'Angle brackets, attributes, quotes, and closing tags',
    focusKeys: '< > / = " -',
    instructions:
      'Practice clean transitions into angle brackets and double quotes without glancing down at the bottom-right corner of the keyboard.',
    targetWpm: 48,
    targetAccuracy: 96,
    text: '<article class="lesson-card" aria-labelledby="title-1"><header><h2 id="title-1">Touch Typing</h2></header><p>Practice <strong>accuracy</strong> daily.</p></article>',
  },
  {
    id: 'dev-css',
    category: 'programming',
    title: 'CSS Layout & Custom Properties',
    subtitle: 'Curly braces, colons, semicolons, hyphens, and units',
    focusKeys: '{ } : ; - . # %',
    instructions:
      'CSS requires constant right-pinky coordination for colons, semicolons, braces, and hyphens. Keep your right hand anchored near J.',
    targetWpm: 48,
    targetAccuracy: 96,
    text: '.typing-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; color: #d1d0c5; background-color: #2c2e31; border-radius: 0.5rem; }',
  },
  {
    id: 'dev-javascript',
    category: 'programming',
    title: 'JavaScript & TypeScript Logic',
    subtitle: 'Arrow functions, destructuring, parentheses, and template literals',
    focusKeys: '( ) { } [ ] => === ;',
    instructions:
      'Arrow syntax and strict equality operators appear constantly in modern JS/TS. Aim for crisp pairing of opening and closing delimiters.',
    targetWpm: 50,
    targetAccuracy: 96,
    text: 'const calcNetWpm = (chars, seconds) => (seconds <= 0 ? 0 : Math.round(chars / 5 / (seconds / 60))); const scores = sessions.filter((s) => s.accuracy >= 95);',
  },
  {
    id: 'dev-python',
    category: 'programming',
    title: 'Python Functions & Comprehensions',
    subtitle: 'Underscores, colons, list brackets, and f-strings',
    focusKeys: '_ : [ ] ( ) " =',
    instructions:
      'Python replaces braces with underscores, colons, and clean bracketed comprehensions. Watch your Shift + Minus reach for underscores.',
    targetWpm: 50,
    targetAccuracy: 96,
    text: 'def average_wpm(records: list[dict]) -> float: valid = [r["wpm"] for r in records if r["accuracy"] >= 94.0]; return round(sum(valid) / len(valid), 1) if valid else 0.0',
  },
  {
    id: 'dev-java',
    category: 'programming',
    title: 'Java Classes & Streams',
    subtitle: 'Generics, method references, access modifiers, and semicolons',
    focusKeys: '< > ( ) { } :: ; .',
    instructions:
      'Java combines PascalCase identifiers with angle-bracket generics and double colons. Keep Shift transitions smooth.',
    targetWpm: 46,
    targetAccuracy: 96,
    text: 'public List<Integer> topSpeeds(List<Session> logs) { return logs.stream().filter(s -> s.getAccuracy() >= 96.0).map(Session::getWpm).sorted().toList(); }',
  },
  {
    id: 'dev-sql',
    category: 'programming',
    title: 'SQL Queries & Aggregations',
    subtitle: 'Uppercase keywords, snake_case identifiers, aliases, and operators',
    focusKeys: '_ , . ( ) = >= ; *',
    instructions:
      'SQL blends uppercase clauses with snake_case table and column names. Focus on clean underscore and comma transitions.',
    targetWpm: 48,
    targetAccuracy: 96,
    text: 'SELECT u.username, COUNT(t.id) AS total_tests, ROUND(AVG(t.wpm), 1) AS avg_wpm FROM users u JOIN typing_tests t ON t.user_id = u.id WHERE t.accuracy >= 95.0 GROUP BY u.username;',
  },
];
