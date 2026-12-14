import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  calculateDailyStudyHours,
  calculateDppStats,
  calculateMockAverage,
  calculatePreparationMeter,
  calculatePyqStats,
  calculateSubjectProgress,
  calculateWeeklyStudyHours,
} from '../../utils/metrics';
import { detectWeakTopics } from '../../utils/studyIntelligence';
import '../../styles/modules.css';

export default function AnalyticsPage() {
  const { role } = useAuth();
  const { selectedExam, examMeta } = useExam();
  const {
    syllabusProgress,
    customChapters,
    studySessions,
    mockTests,
    mockAttempts,
    pyqAttempts,
    pyqLogs,
    dppAttempts,
    tasks,
    revisions,
    errorLogs,
    dataError,
  } = useStudentData();

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Analytics</h2>
        <p className="panel-subtitle">
          Individual analytics are shown to Student accounts here. Teachers and
          Parents can view permitted student insights from the Dashboard.
        </p>
      </div>
    );
  }

  const subjectProgress = calculateSubjectProgress(
    selectedExam,
    syllabusProgress,
    customChapters
  );
  const allMocks = [...mockAttempts, ...mockTests.filter((m) => m.maxMarks > 0)];
  const meter = calculatePreparationMeter({
    subjectProgress,
    mockTests: allMocks,
    revisions,
    examType: selectedExam,
  });

  const dailyHours = calculateDailyStudyHours(studySessions);
  const weeklyHours = calculateWeeklyStudyHours(studySessions);
  const mockSummary = calculateMockAverage(allMocks, selectedExam);
  const pyqStats = calculatePyqStats(pyqAttempts, pyqLogs);
  const dppStats = calculateDppStats(dppAttempts);
  const completedTasks = tasks.filter((t) => t.completed).length;
  const completedRevisions = revisions.filter((r) => r.completed).length;
  const weakTopics = detectWeakTopics({
    examType: selectedExam,
    mockTests: allMocks,
    errorLogs,
    syllabusProgressMap: syllabusProgress,
  });

  const minutesBySubject = {};
  for (const sub of examMeta.targetSubjects) {
    minutesBySubject[sub] = 0;
  }
  for (const s of studySessions) {
    const key = s.subject || 'Other';
    minutesBySubject[key] =
      (minutesBySubject[key] || 0) + Number(s.durationMinutes || 0);
  }
  const maxMinutes = Math.max(1, ...Object.values(minutesBySubject));

  const examMocks = allMocks.filter(
    (m) =>
      !m.exam ||
      (selectedExam === 'JEE'
        ? m.exam === 'JEE' || m.exam === 'JEE Main' || m.exam === 'JEE Advanced'
        : m.exam === selectedExam)
  );

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>{selectedExam} Real Performance Analytics</h2>
          <p>
            Every chart and figure is calculated exclusively from your persisted
            Firestore records. No sample or estimated numbers are used.
          </p>
        </div>
      </section>

      {dataError && <div className="status-banner is-error">{dataError}</div>}

      {/* Row 1: Core Preparation Metrics */}
      <section className="module-grid-3">
        <div className="card panel-card">
          <span className="pt-label">Syllabus &amp; Preparation Meter</span>
          <strong style={{ fontSize: '1.9rem', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            {meter.score}%
          </strong>
          <span className="panel-subtitle">
            Syllabus {meter.syllabusPercent}% • Mock {meter.mockPercent}% •
            Revision {meter.revisionPercent}%
          </span>
        </div>

        <div className="card panel-card">
          <span className="pt-label">Study Hours (Today / 7d)</span>
          <strong style={{ fontSize: '1.9rem', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            {dailyHours}h / {weeklyHours}h
          </strong>
          <span className="panel-subtitle">
            Across {studySessions.length} logged study session(s)
          </span>
        </div>

        <div className="card panel-card">
          <span className="pt-label">Mock Test Average</span>
          <strong style={{ fontSize: '1.9rem', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            {mockSummary.count > 0
              ? `${mockSummary.avgScore}/${mockSummary.avgMaxMarks}`
              : 'No attempts'}
          </strong>
          <span className="panel-subtitle">
            {mockSummary.count > 0
              ? `${mockSummary.avgPercent}% across ${mockSummary.count} test(s)`
              : 'Attempt or log a mock test to view trends'}
          </span>
        </div>
      </section>

      {/* Row 2: PYQ, DPP, Tasks & Revisions */}
      <section className="module-grid-3">
        <div className="card panel-card">
          <span className="pt-label">PYQs Attempted &amp; Accuracy</span>
          <strong style={{ fontSize: '1.75rem', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            {pyqStats.totalAttempted} ({pyqStats.accuracy}%)
          </strong>
          <span className="panel-subtitle">
            {pyqStats.totalCorrect} correct • {pyqStats.markedForReview} marked
            for review
          </span>
        </div>

        <div className="card panel-card">
          <span className="pt-label">DPP Performance</span>
          <strong style={{ fontSize: '1.75rem', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            {dppStats.attemptsCount > 0
              ? `${dppStats.avgAccuracy}% avg`
              : 'No attempts'}
          </strong>
          <span className="panel-subtitle">
            {dppStats.attemptsCount > 0
              ? `${dppStats.totalCorrect}/${dppStats.totalQuestions} across ${dppStats.attemptsCount} DPP(s)`
              : 'Solve a DPP in PYQ Practice -> DPP Bank'}
          </span>
        </div>

        <div className="card panel-card">
          <span className="pt-label">Tasks &amp; Revisions</span>
          <strong style={{ fontSize: '1.75rem', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
            {completedTasks}/{tasks.length} tasks
          </strong>
          <span className="panel-subtitle">
            {completedRevisions}/{revisions.length} revision topics completed
          </span>
        </div>
      </section>

      {/* Subject-wise Syllabus & Study Hours */}
      <div className="module-grid-2">
        <section className="card panel-card">
          <h3 className="panel-title">Subject-wise Syllabus Progress</h3>
          {meter.syllabusPercent === 0 ? (
            <div className="empty-state">
              <p style={{ marginBottom: 10 }}>
                No syllabus stages completed yet.
              </p>
              <Link to="/syllabus" className="btn btn-secondary">
                Open Syllabus Tracker
              </Link>
            </div>
          ) : (
            <div className="item-list">
              {subjectProgress.map((sub) => (
                <div
                  key={sub.id}
                  style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.86rem',
                    }}
                  >
                    <span>{sub.name}</span>
                    <strong>{sub.progress}%</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${sub.progress}%`,
                        backgroundColor: sub.accentColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card panel-card">
          <h3 className="panel-title">Study Hours by Subject</h3>
          {studySessions.length === 0 ? (
            <div className="empty-state">
              <p style={{ marginBottom: 10 }}>
                No study sessions recorded yet.
              </p>
              <Link to="/focus" className="btn btn-secondary">
                Open Focus Timer
              </Link>
            </div>
          ) : (
            <div className="item-list">
              {Object.entries(minutesBySubject).map(([subjectName, mins]) => {
                const hrs = Math.round((mins / 60) * 10) / 10;
                const widthPct = Math.round((mins / maxMinutes) * 100);
                return (
                  <div
                    key={subjectName}
                    style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.86rem',
                      }}
                    >
                      <span>{subjectName}</span>
                      <strong>{hrs} hrs</strong>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${widthPct}%`,
                          background:
                            'linear-gradient(90deg, var(--accent-secondary), var(--accent-primary))',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Mock Scores & Weak Topics */}
      <div className="module-grid-2">
        <section className="card panel-card">
          <h3 className="panel-title">Mock Score Progression ({selectedExam})</h3>
          {examMocks.length === 0 ? (
            <div className="empty-state">
              <p style={{ marginBottom: 10 }}>
                No {selectedExam} mock attempts recorded yet.
              </p>
              <Link to="/mock-tests" className="btn btn-secondary">
                Open Mock Tests
              </Link>
            </div>
          ) : (
            <div className="item-list">
              {examMocks.slice(0, 8).map((test) => {
                const pct = test.maxMarks
                  ? Math.round((test.score / test.maxMarks) * 100)
                  : 0;
                return (
                  <div
                    key={test.id}
                    style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.86rem',
                      }}
                    >
                      <span>{test.testTitle || test.title}</span>
                      <strong>
                        {test.score}/{test.maxMarks} ({pct}%)
                      </strong>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: '#22c55e',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card panel-card">
          <h3 className="panel-title">Weak-Topic Signals ({weakTopics.length})</h3>
          {weakTopics.length === 0 ? (
            <div className="empty-state">
              No weak topics flagged yet. Signals appear from mock test
              mistakes, unresolved error logs, and low syllabus confidence.
            </div>
          ) : (
            <div className="item-list">
              {weakTopics.map((weak) => (
                <div key={weak.key} className="item-row">
                  <div className="item-row-main">
                    <span className="item-row-title">{weak.topic}</span>
                    <div className="item-row-meta">
                      <span className="tag-chip is-warning">{weak.subject}</span>
                      <span>{weak.reasons.join(' • ')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
