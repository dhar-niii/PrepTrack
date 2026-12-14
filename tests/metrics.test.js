import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateChapterCompletion,
  calculateDailyStudyHours,
  calculateDppStats,
  calculateMockAverage,
  calculatePreparationMeter,
  calculatePyqStats,
  calculateSubjectProgress,
  calculateWeeklyStudyHours,
} from '../src/utils/metrics.js';
import {
  computeNextRevisionDate,
  detectWeakTopics,
  generatePersonalizedPlan,
  getDueReminders,
} from '../src/utils/studyIntelligence.js';

test('new student with zero records gets 0% progress and null mock average', () => {
  const subjects = calculateSubjectProgress('JEE', {});
  assert.equal(subjects.length, 3);
  assert.deepEqual(
    subjects.map((s) => s.progress),
    [0, 0, 0]
  );

  const mockSummary = calculateMockAverage([], 'JEE');
  assert.equal(mockSummary.count, 0);
  assert.equal(mockSummary.avgScore, null);
  assert.equal(mockSummary.avgPercent, 0);

  const meter = calculatePreparationMeter({
    subjectProgress: subjects,
    mockTests: [],
    revisions: [],
    examType: 'JEE',
  });
  assert.equal(meter.score, 0);
  assert.equal(meter.hasAnyData, false);
});

test('calculateChapterCompletion computes topic-based progress when topics exist and falls back to 5 stages otherwise', () => {
  assert.equal(calculateChapterCompletion(null), 0);
  assert.equal(
    calculateChapterCompletion({
      theory: true,
      ncert: false,
      practice: false,
      pyqs: false,
      revised: false,
    }),
    20
  );
  assert.equal(
    calculateChapterCompletion(
      {
        completedTopics: { t1: true, t2: false },
        customTopics: [{ id: 'ct1', title: 'Custom', completed: true }],
      },
      { topics: [{ id: 't1' }, { id: 't2' }] }
    ),
    67
  );
});

test('calculateSubjectProgress and calculatePreparationMeter reflect real records', () => {
  const progressMap = {
    'neet-bio-cell': {
      completedTopics: {
        'neet-bio-cell-t1': true,
        'neet-bio-cell-t2': true,
        'neet-bio-cell-t3': true,
      },
    },
    'neet-phy-kinematics': {
      completedTopics: {
        'neet-phy-kinematics-t1': true,
      },
    },
  };
  const subjects = calculateSubjectProgress('NEET', progressMap);
  const phy = subjects.find((s) => s.rawSubject === 'Physics');
  const bio = subjects.find((s) => s.rawSubject === 'Biology');

  // 10 NEET Physics chapters, 1 at 33% -> Math.round(33 / 10) = 3
  assert.equal(phy.progress, 3);
  assert.equal(phy.chaptersCompleted, 0);

  // 9 NEET Biology chapters, 1 at 100% -> Math.round(100 / 9) = 11
  assert.equal(bio.progress, 11);
  assert.equal(bio.chaptersCompleted, 1);

  const nowMs = 1_700_000_000_000;
  const meter = calculatePreparationMeter({
    subjectProgress: subjects,
    mockTests: [{ exam: 'NEET', score: 540, maxMarks: 720 }],
    revisions: [{ exam: 'NEET', nextRevisionAt: nowMs + 86_400_000 }],
    examType: 'NEET',
    nowMs,
  });

  // syllabusPercent = Math.round((3 + 0 + 11) / 3) = 5; mockPercent = 75; revisionPercent = 100
  // score = Math.round(5*0.6 + 75*0.2 + 100*0.2) = Math.round(3 + 15 + 20) = 38
  assert.equal(meter.syllabusPercent, 5);
  assert.equal(meter.mockPercent, 75);
  assert.equal(meter.revisionPercent, 100);
  assert.equal(meter.score, 38);
  assert.equal(meter.hasAnyData, true);
});

test('study hours, PYQ stats, and DPP stats compute accurately from real records', () => {
  const nowMs = 1_700_000_000_000;
  const eightDaysAgo = nowMs - 8 * 24 * 60 * 60 * 1000;
  const twoDaysAgo = nowMs - 2 * 24 * 60 * 60 * 1000;

  const weekly = calculateWeeklyStudyHours(
    [
      { durationMinutes: 90, completedAtMs: twoDaysAgo },
      { durationMinutes: 60, completedAtMs: nowMs - 1000 },
      { durationMinutes: 120, completedAtMs: eightDaysAgo },
    ],
    nowMs
  );
  assert.equal(weekly, 2.5);

  const daily = calculateDailyStudyHours(
    [
      { durationMinutes: 90, completedAtMs: twoDaysAgo },
      { durationMinutes: 60, completedAtMs: nowMs - 1000 },
    ],
    nowMs
  );
  assert.equal(daily, 1);

  const pyqStats = calculatePyqStats(
    {
      q1: { attempted: true, isCorrect: true, markedForReview: false },
      q2: { attempted: true, isCorrect: false, markedForReview: true },
    },
    [{ attempted: 10, correct: 8 }]
  );
  assert.equal(pyqStats.totalAttempted, 12);
  assert.equal(pyqStats.totalCorrect, 9);
  assert.equal(pyqStats.markedForReview, 1);
  assert.equal(pyqStats.accuracy, 75);

  const dppStats = calculateDppStats([
    { score: 2, totalQuestions: 3 },
    { score: 3, totalQuestions: 3 },
  ]);
  assert.equal(dppStats.attemptsCount, 2);
  assert.equal(dppStats.avgAccuracy, 83);
});

test('weak topic detection, spaced repetition, personalized plan, and reminders work accurately', () => {
  const nowMs = 1_700_000_000_000;
  assert.equal(
    computeNextRevisionDate(1, nowMs),
    nowMs + 3 * 24 * 60 * 60 * 1000
  );
  assert.equal(
    computeNextRevisionDate(5, nowMs),
    nowMs + 21 * 24 * 60 * 60 * 1000
  );

  const weak = detectWeakTopics({
    examType: 'JEE',
    mockTests: [{ exam: 'JEE Main', title: 'Mock #1', weakTopics: ['Electrostatics'] }],
    errorLogs: [
      {
        exam: 'JEE',
        subject: 'Physics',
        chapter: 'Rotational Motion',
        errorType: 'Conceptual',
        resolved: false,
      },
    ],
    syllabusProgressMap: {
      'jm-math-calc-int': { confidence: 1 },
    },
  });

  assert.equal(weak.length, 3);

  const plan = generatePersonalizedPlan({
    examType: 'JEE',
    weakTopics: weak,
    revisions: [
      {
        id: 'r1',
        exam: 'JEE',
        subject: 'Chemistry',
        chapterTitle: 'Ionic Equilibrium',
        nextRevisionAt: nowMs - 1000,
      },
    ],
    syllabusProgressMap: {},
    existingTasks: [],
    nowMs,
  });

  assert.ok(plan.length >= 4);
  assert.ok(plan.some((p) => p.title.includes('Electrostatics')));
  assert.ok(plan.some((p) => p.title.includes('Ionic Equilibrium')));

  const reminders = getDueReminders({
    tasks: [
      {
        id: 't1',
        title: 'Revise Optics',
        subject: 'Physics',
        dueDate: new Date(nowMs).toISOString().slice(0, 10),
        completed: false,
      },
    ],
    revisions: [
      {
        id: 'r1',
        chapterTitle: 'Ionic Equilibrium',
        subject: 'Chemistry',
        nextRevisionAt: nowMs - 1000,
      },
    ],
    nowMs,
  });

  assert.equal(reminders.length, 2);
});
