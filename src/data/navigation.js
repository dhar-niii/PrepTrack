import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  FileCheck2,
  History,
  RotateCcw,
  AlertTriangle,
  NotebookPen,
  Timer,
  BarChart3,
  Settings,
} from 'lucide-react';

/**
 * Dashboard route plus all 10 PrepTrack modules.
 * Keeping navigation metadata in one array ensures the Sidebar, Topbar,
 * and module placeholder pages always stay in sync.
 */
export const DASHBOARD_ROUTE = {
  id: 'dashboard',
  title: 'Dashboard',
  path: '/',
  icon: LayoutDashboard,
  description: 'Overview of your JEE / NEET preparation workspace.',
};

export const PROJECT_MODULES = [
  {
    id: 'syllabus',
    number: 1,
    title: 'Syllabus Tracker',
    path: '/syllabus',
    icon: BookOpen,
    description:
      'Track chapter-by-chapter completion, NCERT reading status, and topic weightage for JEE or NEET.',
    plannedFeatures: [
      'Filter chapters by Physics, Chemistry, Mathematics, or Biology',
      'Mark theory, solved examples, and PYQ completion per chapter',
      'Highlight high-weightage chapters for upcoming exams',
    ],
    firestoreCollection: 'students/{uid}/syllabusProgress',
  },
  {
    id: 'planner',
    number: 2,
    title: 'Study Planner',
    path: '/planner',
    icon: CalendarDays,
    description:
      'Plan daily study blocks, weekly targets, and pending chapter tasks without losing track.',
    plannedFeatures: [
      'Create, prioritize, and reschedule daily study tasks',
      'Assign tasks to specific subjects and chapters',
      'Sync task completion directly with Dashboard upcoming tasks',
    ],
    firestoreCollection: 'students/{uid}/tasks',
  },
  {
    id: 'mock-tests',
    number: 3,
    title: 'Mock Tests',
    path: '/mock-tests',
    icon: FileCheck2,
    description:
      'Log full-syllabus and part-test mock scores, accuracy percentages, and time spent per section.',
    plannedFeatures: [
      'Record JEE (300 marks) and NEET (720 marks) mock test scores',
      'Compare subject-wise marks and negative marking impact',
      'Track score progression across test series',
    ],
    firestoreCollection: 'students/{uid}/mockTests',
  },
  {
    id: 'pyqs',
    number: 4,
    title: 'PYQ Practice',
    path: '/pyqs',
    icon: History,
    description:
      'Organize Previous Year Questions solved across recent exam shifts and chapter sets.',
    plannedFeatures: [
      'Log solved PYQs by year, shift, and chapter',
      'Bookmark tricky PYQs for timed re-practice',
      'Measure chapter-wise PYQ mastery percentage',
    ],
    firestoreCollection: 'students/{uid}/pyqLogs',
  },
  {
    id: 'revision',
    number: 5,
    title: 'Revision Hub',
    path: '/revision',
    icon: RotateCcw,
    description:
      'Keep older chapters fresh with structured revision cycles and spaced-repetition reminders.',
    plannedFeatures: [
      'Schedule 7-day, 21-day, and pre-exam revision passes',
      'Track confidence rating after each revision round',
      'Surface neglected chapters that need immediate review',
    ],
    firestoreCollection: 'students/{uid}/revisions',
  },
  {
    id: 'error-log',
    number: 6,
    title: 'Error Log',
    path: '/error-log',
    icon: AlertTriangle,
    description:
      'Build a personal mistake notebook categorizing conceptual gaps, silly errors, and time traps.',
    plannedFeatures: [
      'Tag errors by cause (Conceptual, Calculation, Misread, Formula)',
      'Attach corrective takeaways for quick review before mocks',
      'Mark mistakes as resolved once re-tested',
    ],
    firestoreCollection: 'students/{uid}/errorLogs',
  },
  {
    id: 'notes',
    number: 7,
    title: 'Formula & Notes',
    path: '/notes',
    icon: NotebookPen,
    description:
      'Store concise formula sheets, reaction summaries, and NCERT highlight notes per chapter.',
    plannedFeatures: [
      'Organize quick-review cards by subject and chapter',
      'Pin high-yield formulas and organic chemistry named reactions',
      'Search notes rapidly during revision sprints',
    ],
    firestoreCollection: 'students/{uid}/notes',
  },
  {
    id: 'focus',
    number: 8,
    title: 'Focus Timer',
    path: '/focus',
    icon: Timer,
    description:
      'Run distraction-free Pomodoro or custom exam-length study sessions with subject logging.',
    plannedFeatures: [
      'Configurable 25/5, 50/10, and 3-hour exam simulation timers',
      'Tag each focus block to a subject before starting',
      'Accumulate real daily and weekly study hours automatically',
    ],
    firestoreCollection: 'students/{uid}/studySessions',
  },
  {
    id: 'analytics',
    number: 9,
    title: 'Analytics',
    path: '/analytics',
    icon: BarChart3,
    description:
      'Visualize study consistency, syllabus velocity, and mock-test score trends across subjects.',
    plannedFeatures: [
      'Weekly study hours breakdown by subject',
      'Accuracy vs. attempt rate scatter insights from mocks',
      'Weak-chapter detection combining error logs and test scores',
    ],
    firestoreCollection: 'students/{uid}/analyticsSnapshots',
  },
  {
    id: 'settings',
    number: 10,
    title: 'Settings & Sync',
    path: '/settings',
    icon: Settings,
    description:
      'Manage examination target year, study preferences, and upcoming Firebase Auth & Firestore sync.',
    plannedFeatures: [
      'Connect Firebase Authentication (Google / Email sign-in)',
      'Set target exam attempt year and daily study-hour goal',
      'Inspect Firestore cloud sync status and export local data',
    ],
    firestoreCollection: 'students/{uid}/profile',
  },
];

export const ALL_ROUTES = [DASHBOARD_ROUTE, ...PROJECT_MODULES];
