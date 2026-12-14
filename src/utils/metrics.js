import { EXAM_OPTIONS } from '../data/exams.js';
import { getCatalogForExam } from '../data/syllabusCatalog.js';

export const CHAPTER_STAGES = ['theory', 'ncert', 'practice', 'pyqs', 'revised'];

const SUBJECT_ACCENT_MAP = {
  Physics: '#A855F7',
  Chemistry: '#38BDF8',
  Mathematics: '#22C55E',
  Biology: '#22C55E',
};

/**
 * Converts Firestore Timestamp, Date, ISO string, or number into epoch ms.
 */
export function toEpochMs(value) {
  if (!value) return null;
  if (typeof value === 'number') return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.seconds === 'number') return value.seconds * 1000;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Computes completion percentage (0..100) for a single syllabus chapter record.
 * - When topics exist (built-in or custom), percentage is derived directly from
 *   actual topic checkboxes completed.
 * - Falls back to the 5 study stages when a custom chapter has 0 topics.
 */
export function calculateChapterCompletion(record, chapter = null) {
  const builtInTopics = chapter?.topics || [];
  const customTopics = record?.customTopics || [];
  const totalTopics = builtInTopics.length + customTopics.length;

  if (totalTopics > 0) {
    const builtInDone = builtInTopics.filter(
      (t) => Boolean(record?.completedTopics?.[t.id])
    ).length;
    const customDone = customTopics.filter((t) => Boolean(t.completed)).length;
    return Math.round(((builtInDone + customDone) / totalTopics) * 100);
  }

  if (!record) return 0;
  const doneCount = CHAPTER_STAGES.reduce(
    (sum, stage) => (record[stage] ? sum + 1 : sum),
    0
  );
  return Math.round((doneCount / CHAPTER_STAGES.length) * 100);
}

/**
 * Computes subject-wise progress directly from actual Firestore syllabusProgress
 * and customChapters records. New accounts with zero records accurately show 0%.
 */
export function calculateSubjectProgress(
  examType,
  progressMap = {},
  customChapters = []
) {
  const safeExam = examType === 'NEET' ? 'NEET' : 'JEE';
  const normalizedTrack =
    examType === 'JEE Advanced' ? 'JEE Advanced' : safeExam === 'NEET' ? 'NEET' : 'JEE Main';

  const builtIn = getCatalogForExam(normalizedTrack);
  const matchingCustom = customChapters.filter(
    (ch) => ch.exam === normalizedTrack || (examType === 'JEE' && ch.exam === 'JEE Main')
  );
  const catalog = [...builtIn, ...matchingCustom];
  const subjects = EXAM_OPTIONS[safeExam].targetSubjects;

  return subjects.map((subjectName) => {
    const chapters = catalog.filter((ch) => ch.subject === subjectName);
    const totalChapters = chapters.length;

    let percentSum = 0;
    let completedChapters = 0;
    let nextFocusChapter = null;

    for (const chapter of chapters) {
      const record = progressMap[chapter.id];
      const pct = calculateChapterCompletion(record, chapter);
      percentSum += pct;

      if (pct === 100) {
        completedChapters += 1;
      } else if (!nextFocusChapter && chapter.weightage === 'High') {
        nextFocusChapter = chapter.title;
      }
    }

    if (!nextFocusChapter && chapters.length > 0 && completedChapters < totalChapters) {
      const firstIncomplete = chapters.find(
        (ch) => calculateChapterCompletion(progressMap[ch.id], ch) < 100
      );
      nextFocusChapter = firstIncomplete?.title || chapters[0].title;
    }

    const progress =
      totalChapters > 0 ? Math.round(percentSum / totalChapters) : 0;

    return {
      id: subjectName.toLowerCase(),
      name: subjectName === 'Biology' ? 'Biology (Botany & Zoology)' : subjectName,
      rawSubject: subjectName,
      chaptersCompleted: completedChapters,
      totalChapters,
      progress,
      focusTopic:
        completedChapters === totalChapters && totalChapters > 0
          ? 'All catalog chapters completed'
          : nextFocusChapter || 'Start tracking chapters in Syllabus Tracker',
      accentColor: SUBJECT_ACCENT_MAP[subjectName] || '#A855F7',
    };
  });
}

/**
 * Sums total study hours logged within the trailing 7 days from actual studySessions.
 */
export function calculateWeeklyStudyHours(studySessions = [], nowMs = Date.now()) {
  const sevenDaysAgo = nowMs - 7 * 24 * 60 * 60 * 1000;
  let totalMinutes = 0;

  for (const session of studySessions) {
    const completedMs = toEpochMs(
      session.completedAtMs || session.completedAt || session.createdAt
    );
    const minutes = Number(session.durationMinutes || 0);
    if (minutes > 0 && (!completedMs || completedMs >= sevenDaysAgo)) {
      totalMinutes += minutes;
    }
  }

  return Math.round((totalMinutes / 60) * 10) / 10;
}

/**
 * Sums total study hours logged today (local calendar day) from actual studySessions.
 */
export function calculateDailyStudyHours(studySessions = [], nowMs = Date.now()) {
  const todayStr = new Date(nowMs).toDateString();
  let totalMinutes = 0;

  for (const session of studySessions) {
    const completedMs = toEpochMs(
      session.completedAtMs || session.completedAt || session.createdAt
    );
    const minutes = Number(session.durationMinutes || 0);
    if (minutes > 0 && completedMs && new Date(completedMs).toDateString() === todayStr) {
      totalMinutes += minutes;
    }
  }

  return Math.round((totalMinutes / 60) * 10) / 10;
}

/**
 * Computes real mock test average from actual logged mockTests or mockAttempts.
 */
export function calculateMockAverage(mockRecords = [], examType = 'JEE') {
  const filtered = mockRecords.filter((test) => {
    if (!test.exam) return true;
    if (examType === 'JEE') {
      return test.exam === 'JEE' || test.exam === 'JEE Main' || test.exam === 'JEE Advanced';
    }
    return test.exam === examType;
  });

  if (filtered.length === 0) {
    return {
      count: 0,
      avgScore: null,
      avgMaxMarks: examType === 'NEET' ? 720 : 300,
      avgPercent: 0,
    };
  }

  let totalScore = 0;
  let totalMax = 0;
  for (const test of filtered) {
    const max = Number(test.maxMarks || (examType === 'NEET' ? 720 : 300));
    const score = Number(test.score || 0);
    totalScore += score;
    totalMax += max > 0 ? max : 1;
  }

  return {
    count: filtered.length,
    avgScore: Math.round(totalScore / filtered.length),
    avgMaxMarks: Math.round(totalMax / filtered.length),
    avgPercent: Math.round((totalScore / totalMax) * 100),
  };
}

/**
 * Computes real PYQ stats from interactive attempts and manual book logs.
 */
export function calculatePyqStats(pyqAttempts = {}, pyqLogs = []) {
  const attempts = Object.values(pyqAttempts).filter((a) => a.attempted);
  const interactiveAttempted = attempts.length;
  const interactiveCorrect = attempts.filter((a) => a.isCorrect).length;

  const logAttempted = pyqLogs.reduce(
    (sum, item) => sum + Number(item.attempted || 0),
    0
  );
  const logCorrect = pyqLogs.reduce(
    (sum, item) => sum + Number(item.correct || 0),
    0
  );

  const totalAttempted = interactiveAttempted + logAttempted;
  const totalCorrect = interactiveCorrect + logCorrect;

  return {
    totalAttempted,
    totalCorrect,
    markedForReview: Object.values(pyqAttempts).filter((a) => a.markedForReview)
      .length,
    accuracy:
      totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0,
  };
}

/**
 * Computes real DPP stats from submitted DPP attempts.
 */
export function calculateDppStats(dppAttempts = []) {
  if (dppAttempts.length === 0) {
    return { attemptsCount: 0, avgAccuracy: 0, totalCorrect: 0, totalQuestions: 0 };
  }
  const totalCorrect = dppAttempts.reduce(
    (sum, item) => sum + Number(item.score || 0),
    0
  );
  const totalQuestions = dppAttempts.reduce(
    (sum, item) => sum + Number(item.totalQuestions || 0),
    0
  );
  return {
    attemptsCount: dppAttempts.length,
    totalCorrect,
    totalQuestions,
    avgAccuracy:
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
  };
}

/**
 * Computes the accurate overall Preparation Meter (0..100%) from real records.
 */
export function calculatePreparationMeter({
  subjectProgress = [],
  mockTests = [],
  revisions = [],
  examType = 'JEE',
  nowMs = Date.now(),
}) {
  const syllabusPercent =
    subjectProgress.length > 0
      ? Math.round(
          subjectProgress.reduce((sum, s) => sum + s.progress, 0) /
            subjectProgress.length
        )
      : 0;

  const mockSummary = calculateMockAverage(mockTests, examType);
  const mockPercent = mockSummary.count > 0 ? mockSummary.avgPercent : 0;

  const examRevisions = revisions.filter((rev) => {
    if (!rev.exam) return true;
    if (examType === 'JEE') {
      return rev.exam === 'JEE' || rev.exam === 'JEE Main' || rev.exam === 'JEE Advanced';
    }
    return rev.exam === examType;
  });

  let revisionPercent = 0;
  if (examRevisions.length > 0) {
    const onTrack = examRevisions.filter((rev) => {
      if (rev.completed) return true;
      const nextMs = toEpochMs(rev.nextRevisionAt);
      return !nextMs || nextMs >= nowMs;
    }).length;
    revisionPercent = Math.round((onTrack / examRevisions.length) * 100);
  }

  const score = Math.round(
    syllabusPercent * 0.6 + mockPercent * 0.2 + revisionPercent * 0.2
  );

  return {
    score,
    syllabusPercent,
    mockPercent,
    revisionPercent,
    hasAnyData:
      syllabusPercent > 0 || mockSummary.count > 0 || examRevisions.length > 0,
  };
}
