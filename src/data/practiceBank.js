/**
 * Built-in JEE Main, JEE Advanced, and NEET Practice Questions and DPP Question Bank.
 *
 * IMPORTANT INTEGRITY RULE:
 * These built-in items are labeled clearly as `Practice Question` (not claimed as
 * official past-year exam papers unless a student/teacher explicitly adds a verified PYQ).
 */

export const PRACTICE_QUESTIONS = [
  // JEE Main
  {
    id: 'pq-jm-phy-1',
    exam: 'JEE Main',
    subject: 'Physics',
    chapter: 'Kinematics & Relative Motion',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'A particle starts from rest with uniform acceleration 4 m/s^2. What distance does it cover during the 3rd second of its motion?',
    options: ['8 m', '10 m', '12 m', '18 m'],
    correctAnswer: '10 m',
    explanation:
      'Distance in nth second: s_n = u + a(n - 1/2). With u = 0, a = 4, n = 3: s_3 = 4 * (3 - 0.5) = 10 m.',
  },
  {
    id: 'pq-jm-phy-2',
    exam: 'JEE Main',
    subject: 'Physics',
    chapter: 'Current Electricity',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'Two resistors of 6 ohm and 3 ohm are connected in parallel across a 12 V ideal battery. What is the total current drawn from the battery?',
    options: ['2 A', '4 A', '6 A', '9 A'],
    correctAnswer: '6 A',
    explanation:
      'Equivalent resistance R_eq = (6 * 3)/(6 + 3) = 2 ohm. Current I = V / R_eq = 12 / 2 = 6 A.',
  },
  {
    id: 'pq-jm-chem-1',
    exam: 'JEE Main',
    subject: 'Chemistry',
    chapter: 'Chemical & Ionic Equilibrium',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'What is the pH of a 0.001 M aqueous HCl solution at 25°C assuming complete dissociation?',
    options: ['1', '2', '3', '11'],
    correctAnswer: '3',
    explanation:
      '[H+] = 10^-3 M, so pH = -log10(10^-3) = 3.',
  },
  {
    id: 'pq-jm-math-1',
    exam: 'JEE Main',
    subject: 'Mathematics',
    chapter: 'Quadratic Equations & Complex Numbers',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'If alpha and beta are the roots of x^2 - 5x + 6 = 0, what is the value of alpha^2 + beta^2?',
    options: ['11', '13', '17', '25'],
    correctAnswer: '13',
    explanation:
      'alpha + beta = 5 and alpha*beta = 6. Hence alpha^2 + beta^2 = (alpha + beta)^2 - 2*alpha*beta = 25 - 12 = 13.',
  },

  // JEE Advanced
  {
    id: 'pq-ja-phy-1',
    exam: 'JEE Advanced',
    subject: 'Physics',
    chapter: 'Rigid Body Dynamics & Angular Momentum',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'A uniform solid sphere of mass M and radius R rolls without slipping down an incline of angle 30° (g = 10 m/s^2). What is its translational acceleration?',
    options: ['2.5 m/s^2', '3.57 m/s^2', '5.0 m/s^2', '7.14 m/s^2'],
    correctAnswer: '3.57 m/s^2',
    explanation:
      'a = g sin(theta) / (1 + I/(MR^2)). For a solid sphere I/(MR^2) = 2/5, so a = (10 * 0.5) / (7/5) = 25/7 ≈ 3.57 m/s^2.',
  },
  {
    id: 'pq-ja-chem-1',
    exam: 'JEE Advanced',
    subject: 'Chemistry',
    chapter: 'Quantum Numbers, Real Gases & Chemical Kinetics',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'For a first-order reaction with rate constant k = 0.0693 min^-1 (taking ln 2 = 0.693), how long does it take for 75% of the reactant to be consumed?',
    options: ['10 min', '15 min', '20 min', '30 min'],
    correctAnswer: '20 min',
    explanation:
      'Half-life t_1/2 = 0.693 / 0.0693 = 10 min. 75% consumption equals 2 half-lives = 20 min.',
  },
  {
    id: 'pq-ja-math-1',
    exam: 'JEE Advanced',
    subject: 'Mathematics',
    chapter: 'Definite Integrals, Leibnitz Rule & Differential Equations',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'Evaluate the definite integral of (x * cos(x^2)) dx from x = 0 to x = sqrt(pi/2).',
    options: ['0', '0.5', '1', 'pi/4'],
    correctAnswer: '0.5',
    explanation:
      'Substitute u = x^2, du = 2x dx. Integral becomes (1/2) * integral of cos(u) du from 0 to pi/2 = (1/2)[sin(pi/2) - sin(0)] = 0.5.',
  },

  // NEET
  {
    id: 'pq-neet-phy-1',
    exam: 'NEET',
    subject: 'Physics',
    chapter: 'Ray & Wave Optics',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'A thin convex lens has focal length +25 cm. What is its optical power in dioptres?',
    options: ['+0.04 D', '+2.5 D', '+4.0 D', '-4.0 D'],
    correctAnswer: '+4.0 D',
    explanation:
      'Power P = 1 / f(in meters) = 1 / 0.25 = +4.0 D.',
  },
  {
    id: 'pq-neet-chem-1',
    exam: 'NEET',
    subject: 'Chemistry',
    chapter: 'Chemical Bonding & Periodicity',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'What is the hybridization of the central carbon atom in methane (CH4) and its H-C-H bond angle?',
    options: ['sp2, 120°', 'sp3, 109.5°', 'sp, 180°', 'sp3d, 90°'],
    correctAnswer: 'sp3, 109.5°',
    explanation:
      'Carbon in CH4 forms 4 sigma bonds with no lone pairs (steric number 4), giving sp3 hybridization and tetrahedral 109.5° bond angle.',
  },
  {
    id: 'pq-neet-bio-1',
    exam: 'NEET',
    subject: 'Biology',
    chapter: 'Cell: Unit of Life, Cycle & Biomolecules',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'During which phase of the eukaryotic cell cycle does DNA replication take place?',
    options: ['G1 phase', 'S phase', 'G2 phase', 'M phase'],
    correctAnswer: 'S phase',
    explanation:
      'In interphase, the S (Synthesis) phase is dedicated to DNA replication, doubling the DNA content from 2C to 4C while chromosome number remains 2n.',
  },
  {
    id: 'pq-neet-bio-2',
    exam: 'NEET',
    subject: 'Biology',
    chapter: 'Inheritance, Molecular Basis & Evolution',
    sourceType: 'Practice Question',
    verifiedPyq: false,
    year: '',
    type: 'mcq',
    prompt:
      'Which enzyme synthesizes an RNA primer or catalyzes polymerization of deoxyribonucleotides in the 5\' -> 3\' direction during DNA replication?',
    options: [
      'DNA polymerase synthesizes in 5\' -> 3\' direction',
      'DNA helicase synthesizes DNA in 3\' -> 5\' direction',
      'DNA ligase adds ribonucleotides',
      'RNA polymerase I unwinds the double helix without primers',
    ],
    correctAnswer: 'DNA polymerase synthesizes in 5\' -> 3\' direction',
    explanation:
      'DNA-dependent DNA polymerase always catalyzes polymerization in only one direction: 5\' -> 3\'.',
  },
];

export const DPP_BANK = [
  {
    id: 'dpp-phy-num-1',
    title: 'DPP #1 — Physics Numericals (Electrostatics & Current)',
    exam: 'JEE Main',
    subject: 'Physics',
    chapter: 'Electrostatics & Capacitance',
    difficulty: 'Medium',
    questions: [
      {
        id: 'dpp-p1-q1',
        type: 'numerical',
        prompt:
          'Three capacitors of 6 uF each are connected in series. Find their equivalent capacitance in uF.',
        options: [],
        correctAnswer: '2',
        explanation: '1/C_eq = 1/6 + 1/6 + 1/6 = 3/6 = 1/2, so C_eq = 2 uF.',
      },
      {
        id: 'dpp-p1-q2',
        type: 'numerical',
        prompt:
          'A 10 ohm resistor carries a steady current of 3 A for 2 seconds. Calculate the heat dissipated in Joules.',
        options: [],
        correctAnswer: '180',
        explanation: 'H = I^2 * R * t = 3^2 * 10 * 2 = 9 * 20 = 180 J.',
      },
      {
        id: 'dpp-p1-q3',
        type: 'numerical',
        prompt:
          'A point charge of 2 uC is placed in an electric field of 5000 N/C. Find the magnitude of electrostatic force in milliNewtons (mN).',
        options: [],
        correctAnswer: '10',
        explanation: 'F = qE = (2 x 10^-6 C) * 5000 N/C = 0.01 N = 10 mN.',
      },
    ],
  },
  {
    id: 'dpp-chem-1',
    title: 'DPP #2 — Chemistry Conceptual & Numericals',
    exam: 'JEE Main',
    subject: 'Chemistry',
    chapter: 'Mole Concept & Atomic Structure',
    difficulty: 'Medium',
    questions: [
      {
        id: 'dpp-c1-q1',
        type: 'numerical',
        prompt:
          'How many moles of CO2 are produced by complete combustion of 3 moles of methane (CH4) in excess oxygen?',
        options: [],
        correctAnswer: '3',
        explanation:
          'CH4 + 2 O2 -> CO2 + 2 H2O. Stoichiometric ratio of CH4 to CO2 is 1:1, so 3 moles CH4 give 3 moles CO2.',
      },
      {
        id: 'dpp-c1-q2',
        type: 'mcq',
        prompt:
          'Which set of quantum numbers (n, l, m_l, m_s) is NOT permissible for an electron in an atom?',
        options: [
          '(3, 2, -2, +1/2)',
          '(2, 2, 0, -1/2)',
          '(4, 1, 1, +1/2)',
          '(1, 0, 0, -1/2)',
        ],
        correctAnswer: '(2, 2, 0, -1/2)',
        explanation:
          'The azimuthal quantum number l must satisfy 0 <= l <= n - 1. When n = 2, l cannot equal 2.',
      },
      {
        id: 'dpp-c1-q3',
        type: 'numerical',
        prompt:
          'Calculate the molarity (in mol/L) of a solution containing 0.5 moles of NaCl dissolved to make 250 mL of solution.',
        options: [],
        correctAnswer: '2',
        explanation: 'M = n / V(L) = 0.5 / 0.25 = 2 mol/L.',
      },
    ],
  },
  {
    id: 'dpp-math-1',
    title: 'DPP #3 — JEE Problem-Solving Mathematics',
    exam: 'JEE Advanced',
    subject: 'Mathematics',
    chapter: 'Functions, Limits, Continuity & AOD',
    difficulty: 'Hard',
    questions: [
      {
        id: 'dpp-m1-q1',
        type: 'mcq',
        prompt:
          'What is the minimum value of f(x) = x + 4/x for x > 0?',
        options: ['2', '4', '6', '8'],
        correctAnswer: '4',
        explanation:
          'By AM-GM inequality, (x + 4/x)/2 >= sqrt(x * 4/x) = 2, so x + 4/x >= 4 (achieved at x = 2).',
      },
      {
        id: 'dpp-m1-q2',
        type: 'numerical',
        prompt:
          'Find the slope of the tangent to the curve y = x^3 - 3x + 2 at x = 2.',
        options: [],
        correctAnswer: '9',
        explanation: 'dy/dx = 3x^2 - 3. At x = 2, slope = 3(4) - 3 = 9.',
      },
      {
        id: 'dpp-m1-q3',
        type: 'mcq',
        prompt: 'Evaluate lim (x -> 0) [sin(5x) / x].',
        options: ['0', '1', '5', '1/5'],
        correctAnswer: '5',
        explanation:
          'lim (x -> 0) [sin(5x)/(5x)] * 5 = 1 * 5 = 5.',
      },
    ],
  },
  {
    id: 'dpp-bio-1',
    title: 'DPP #4 — NEET Biology NCERT MCQs',
    exam: 'NEET',
    subject: 'Biology',
    chapter: 'Human Physiology & Genetics',
    difficulty: 'Medium',
    questions: [
      {
        id: 'dpp-b1-q1',
        type: 'mcq',
        prompt:
          'Which chamber of the human heart pumps oxygenated blood into the aorta for systemic circulation?',
        options: [
          'Right atrium',
          'Right ventricle',
          'Left atrium',
          'Left ventricle',
        ],
        correctAnswer: 'Left ventricle',
        explanation:
          'The thick-walled left ventricle pumps oxygenated blood through the aortic valve into the aorta.',
      },
      {
        id: 'dpp-b1-q2',
        type: 'mcq',
        prompt:
          'In a Mendelian monohybrid cross between two heterozygous tall pea plants (Tt x Tt), what is the expected genotypic ratio?',
        options: ['3:1', '1:2:1', '9:3:3:1', '1:1'],
        correctAnswer: '1:2:1',
        explanation:
          'Crossing Tt x Tt yields 1 TT : 2 Tt : 1 tt genotypically (3:1 phenotypically).',
      },
      {
        id: 'dpp-b1-q3',
        type: 'mcq',
        prompt:
          'Which hormone is secreted by the beta cells of the Islets of Langerhans in the pancreas?',
        options: ['Glucagon', 'Insulin', 'Thyroxine', 'Cortisol'],
        correctAnswer: 'Insulin',
        explanation:
          'Beta cells secrete insulin (hypoglycemic hormone), whereas alpha cells secrete glucagon.',
      },
    ],
  },
];
