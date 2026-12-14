import { getCatalogForExam } from '../data/syllabusCatalog.js';
import { calculateChapterCompletion, toEpochMs } from './metrics.js';

function matchesExamTrack(recordExam, activeExam) {
  if (!recordExam) return true;
  if (activeExam === 'JEE') {
    return (
      recordExam === 'JEE' ||
      recordExam === 'JEE Main' ||
      recordExam === 'JEE Advanced'
    );
  }
  return recordExam === activeExam;
}

/**
 * Computes spaced-repetition next review timestamp in ms from confidence (1..5).
 */
export function computeNextRevisionDate(confidence = 3, fromDateMs = Date.now()) {
  const level = Number(confidence);
  let days = 7;
  if (level <= 2) days = 3;
  else if (level >= 4) days = 21;
  return fromDateMs + days * 24 * 60 * 60 * 1000;
}

/**
 * Aggregates weak topics strictly from real mockTests, unresolved errorLogs,
 * and low-confidence syllabus chapters.
 */
export function detectWeakTopics({
  examType = 'JEE',
  mockTests = [],
  errorLogs = [],
  syllabusProgressMap = {},
}) {
  const topicScores = new Map();

  function addSignal(topicName, subject, weight, reason) {
    const clean = String(topicName || '').trim();
    if (!clean) return;
    const key = `${subject || 'General'}::${clean.toLowerCase()}`;
    const existing = topicScores.get(key) || {
      key,
      topic: clean,
      subject: subject || 'General',
      severity: 0,
      reasons: [],
    };
    existing.severity += weight;
    if (!existing.reasons.includes(reason)) {
      existing.reasons.push(reason);
    }
    topicScores.set(key, existing);
  }

  // 1. Signals from logged mock tests
  for (const test of mockTests) {
    if (!matchesExamTrack(test.exam, examType)) continue;
    const weakList = Array.isArray(test.weakTopics) ? test.weakTopics : [];
    for (const item of weakList) {
      if (typeof item === 'string') {
        addSignal(item, 'Mock Review', 3, `Flagged in ${test.testTitle || test.title || 'Mock Test'}`);
      } else if (item?.topic) {
        addSignal(
          item.topic,
          item.subject || 'Mock Review',
          3,
          `Flagged in ${test.testTitle || test.title || 'Mock Test'}`
        );
      }
    }
  }

  // 2. Signals from unresolved error log entries
  for (const entry of errorLogs) {
    if (entry.resolved) continue;
    if (!matchesExamTrack(entry.exam, examType)) continue;
    const weight = 2 + Math.max(0, Number(entry.repeatCount || 1) - 1);
    addSignal(
      entry.chapter || entry.topic,
      entry.subject || 'Error Log',
      weight,
      `Unresolved ${entry.errorType || 'mistake'} error (${entry.repeatCount || 1}x)`
    );
  }

  // 3. Signals from low-confidence chapters in syllabusProgress
  const catalog =
    examType === 'JEE'
      ? [...getCatalogForExam('JEE Main'), ...getCatalogForExam('JEE Advanced')]
      : getCatalogForExam(examType);
  for (const chapter of catalog) {
    const progress = syllabusProgressMap[chapter.id];
    if (!progress) continue;
    const conf = Number(progress.confidence || 0);
    if (conf > 0 && conf <= 2) {
      addSignal(
        chapter.title,
        chapter.subject,
        2,
        `Low syllabus confidence (${conf}/5)`
      );
    }
  }

  return Array.from(topicScores.values())
    .sort((a, b) => b.severity - a.severity)
    .slice(0, 8);
}

/**
 * Generates personalized study plan suggestions from real weak topics,
 * overdue revisions, and incomplete high-weightage chapters.
 */
export function generatePersonalizedPlan({
  examType = 'JEE',
  weakTopics = [],
  revisions = [],
  syllabusProgressMap = {},
  existingTasks = [],
  nowMs = Date.now(),
}) {
  const existingTitles = new Set(
    existingTasks
      .filter((t) => !t.completed)
      .map((t) => String(t.title || '').trim().toLowerCase())
  );

  const suggestions = [];

  function pushSuggestion(item) {
    const key = item.title.toLowerCase();
    if (existingTitles.has(key)) return;
    if (suggestions.some((s) => s.title.toLowerCase() === key)) return;
    suggestions.push(item);
  }

  // Priority 1: Address detected weak topics
  for (const weak of weakTopics.slice(0, 3)) {
    pushSuggestion({
      title: `Targeted practice & error fix: ${weak.topic}`,
      subject: weak.subject,
      priority: 'High',
      reason: weak.reasons.join(' • '),
      dueDate: new Date(nowMs + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    });
  }

  // Priority 2: Overdue revisions
  const dueRevisions = revisions.filter((rev) => {
    if (!matchesExamTrack(rev.exam, examType)) return false;
    if (rev.completed) return false;
    const nextMs = toEpochMs(rev.nextRevisionAt);
    return nextMs !== null && nextMs <= nowMs;
  });

  for (const rev of dueRevisions.slice(0, 2)) {
    pushSuggestion({
      title: `Spaced revision pass: ${rev.chapterTitle}`,
      subject: rev.subject,
      priority: 'High',
      reason: 'Revision interval is due',
      dueDate: new Date(nowMs).toISOString().slice(0, 10),
    });
  }

  // Priority 3: High-weightage unfinished syllabus chapters
  const catalog = getCatalogForExam(examType);
  for (const chapter of catalog) {
    if (suggestions.length >= 5) break;
    if (chapter.weightage !== 'High') continue;
    const pct = calculateChapterCompletion(syllabusProgressMap[chapter.id]);
    if (pct < 100) {
      pushSuggestion({
        title: `Advance high-weightage chapter: ${chapter.title}`,
        subject: chapter.subject,
        priority: pct === 0 ? 'Medium' : 'High',
        reason: `Current syllabus completion: ${pct}%`,
        dueDate: new Date(nowMs + 2 * 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10),
      });
    }
  }

  return suggestions;
}

/**
 * Collects real upcoming/overdue reminders from tasks and revision schedules.
 */
export function getDueReminders({ tasks = [], revisions = [], nowMs = Date.now() }) {
  const reminders = [];
  const tomorrowMs = nowMs + 24 * 60 * 60 * 1000;

  for (const task of tasks) {
    if (task.completed) continue;
    const dueMs = toEpochMs(task.dueDate);
    if (dueMs !== null && dueMs <= tomorrowMs) {
      reminders.push({
        id: `task-${task.id}`,
        kind: 'Task',
        title: task.title,
        subject: task.subject || 'General',
        overdue: dueMs < nowMs - 24 * 60 * 60 * 1000,
        route: '/planner',
      });
    }
  }

  for (const rev of revisions) {
    const nextMs = toEpochMs(rev.nextRevisionAt);
    if (nextMs !== null && nextMs <= tomorrowMs) {
      reminders.push({
        id: `rev-${rev.id}`,
        kind: 'Revision',
        title: `Revise ${rev.chapterTitle}`,
        subject: rev.subject || 'General',
        overdue: nextMs < nowMs,
        route: '/revision',
      });
    }
  }

  return reminders;
}
