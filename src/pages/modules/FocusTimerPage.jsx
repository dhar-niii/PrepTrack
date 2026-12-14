import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  deleteStudySession,
  logStudySession,
} from '../../services/studentDataService';
import {
  calculateDailyStudyHours,
  calculateWeeklyStudyHours,
  toEpochMs,
} from '../../utils/metrics';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

export default function FocusTimerPage() {
  const { user, role } = useAuth();
  const { selectedExam, examMeta } = useExam();
  const { studySessions, dataError } = useStudentData();

  const [subject, setSubject] = useState(examMeta.targetSubjects[0]);
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [phase, setPhase] = useState('focus'); // 'focus' | 'break'
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  const [manualMinutes, setManualMinutes] = useState('45');
  const [sessionNotes, setSessionNotes] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const activeSubject = examMeta.targetSubjects.includes(subject)
    ? subject
    : examMeta.targetSubjects[0];

  useEffect(() => {
    if (!isRunning) return undefined;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Focus Timer</h2>
        <p className="panel-subtitle">
          Study session logging is available for Student accounts.
        </p>
      </div>
    );
  }

  function applyDurations(nextFocus, nextBreak, nextPhase = 'focus') {
    const safeFocus = Math.max(1, Math.min(240, Number(nextFocus) || 25));
    const safeBreak = Math.max(1, Math.min(60, Number(nextBreak) || 5));
    setIsRunning(false);
    setHasStarted(false);
    setFocusMinutes(safeFocus);
    setBreakMinutes(safeBreak);
    setPhase(nextPhase);
    setSecondsLeft((nextPhase === 'focus' ? safeFocus : safeBreak) * 60);
  }

  function handleStartOrResume() {
    setIsRunning(true);
    setHasStarted(true);
  }

  function handleSwitchPhase(nextPhase) {
    setIsRunning(false);
    setHasStarted(false);
    setPhase(nextPhase);
    setSecondsLeft((nextPhase === 'focus' ? focusMinutes : breakMinutes) * 60);
  }

  async function handleSaveCompletedTimer() {
    if (!user?.uid) return;
    if (phase === 'break') {
      handleSwitchPhase('focus');
      setStatusMessage('Break finished. Switched back to Focus mode.');
      return;
    }

    const totalSec = focusMinutes * 60;
    const elapsedMinutes = Math.max(
      1,
      Math.round((totalSec - secondsLeft) / 60) || focusMinutes
    );

    setSaving(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await logStudySession(user.uid, {
        exam: selectedExam,
        subject: activeSubject,
        mode: `${focusMinutes}m Focus`,
        durationMinutes: elapsedMinutes,
        notes: sessionNotes,
      });
      setStatusMessage(
        `Saved ${elapsedMinutes} min of ${activeSubject}. Starting ${breakMinutes}m break timer.`
      );
      setSessionNotes('');
      handleSwitchPhase('break');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to save study session.');
    } finally {
      setSaving(false);
    }
  }

  async function handleManualLog(event) {
    event.preventDefault();
    if (!user?.uid) return;
    const mins = Number(manualMinutes);
    if (!mins || mins <= 0) {
      setErrorMessage('Enter a valid duration in minutes.');
      return;
    }

    setSaving(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await logStudySession(user.uid, {
        exam: selectedExam,
        subject: activeSubject,
        mode: 'Manual Study Log',
        durationMinutes: mins,
        notes: sessionNotes,
      });
      setStatusMessage(`Logged ${mins} min of ${activeSubject}.`);
      setSessionNotes('');
    } catch (err) {
      setErrorMessage(err.message || 'Failed to log study session.');
    } finally {
      setSaving(false);
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const dailyHours = calculateDailyStudyHours(studySessions);
  const weeklyHours = calculateWeeklyStudyHours(studySessions);

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Focus Timer &amp; Study Sessions</h2>
          <p>
            Today: <strong>{dailyHours} hrs</strong> • Last 7 days:{' '}
            <strong>{weeklyHours} hrs</strong> ({studySessions.length} logged
            sessions).
          </p>
        </div>

        <div className="tab-row">
          {[
            [25, 5, '25 / 5 Pomodoro'],
            [50, 10, '50 / 10 Deep'],
            [180, 15, '180m Exam Sim'],
          ].map(([f, b, label]) => (
            <button
              key={label}
              type="button"
              className={`tab-btn ${
                focusMinutes === f && breakMinutes === b ? 'is-active' : ''
              }`}
              onClick={() => applyDurations(f, b, 'focus')}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {(errorMessage || dataError) && (
        <div className="status-banner is-error">{errorMessage || dataError}</div>
      )}
      {statusMessage && <div className="status-banner">{statusMessage}</div>}

      <div className="module-grid-2">
        <section className="card panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="panel-title">
              {phase === 'focus' ? 'Focus Session' : 'Break Time'}
            </h3>
            <div className="tab-row">
              <button
                type="button"
                className={`tab-btn ${phase === 'focus' ? 'is-active' : ''}`}
                style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                onClick={() => handleSwitchPhase('focus')}
              >
                Focus
              </button>
              <button
                type="button"
                className={`tab-btn ${phase === 'break' ? 'is-active' : ''}`}
                style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                onClick={() => handleSwitchPhase('break')}
              >
                <Coffee size={12} style={{ marginRight: 4 }} />
                Break
              </button>
            </div>
          </div>

          <div
            style={{
              fontSize: '3.2rem',
              fontWeight: 800,
              fontFamily: 'Plus Jakarta Sans, sans-serif',
              letterSpacing: '0.03em',
              textAlign: 'center',
              padding: '14px 0',
              color: phase === 'break' ? '#86efac' : '#ffffff',
            }}
          >
            {mins}:{secs}
          </div>

          <div className="form-grid">
            <div className="pt-field">
              <label htmlFor="cfg-focus">Focus (min)</label>
              <input
                id="cfg-focus"
                type="number"
                min="1"
                max="240"
                className="pt-input"
                value={focusMinutes}
                disabled={isRunning}
                onChange={(e) =>
                  applyDurations(e.target.value, breakMinutes, phase)
                }
              />
            </div>

            <div className="pt-field">
              <label htmlFor="cfg-break">Break (min)</label>
              <input
                id="cfg-break"
                type="number"
                min="1"
                max="60"
                className="pt-input"
                value={breakMinutes}
                disabled={isRunning}
                onChange={(e) =>
                  applyDurations(focusMinutes, e.target.value, phase)
                }
              />
            </div>

            <div className="pt-field form-grid-full">
              <label htmlFor="focus-subject">Subject</label>
              <select
                id="focus-subject"
                className="pt-select"
                value={activeSubject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {examMeta.targetSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {isRunning ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setIsRunning(false)}
              >
                <Pause size={16} />
                <span>Pause</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleStartOrResume}
              >
                <Play size={16} />
                <span>{hasStarted && secondsLeft > 0 ? 'Resume' : 'Start'}</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => applyDurations(focusMinutes, breakMinutes, phase)}
            >
              <RotateCcw size={16} />
              <span>Reset</span>
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={saving}
              onClick={handleSaveCompletedTimer}
            >
              <CheckCircle2 size={16} />
              <span>
                {phase === 'break'
                  ? 'End Break'
                  : 'Complete & Save Session'}
              </span>
            </button>
          </div>
        </section>

        <section className="card panel-card">
          <h3 className="panel-title">Log Completed Study Session</h3>
          <p className="panel-subtitle">
            Record offline or textbook study blocks so your daily and weekly
            focus totals stay accurate.
          </p>

          <form className="form-grid" onSubmit={handleManualLog}>
            <div className="pt-field">
              <label htmlFor="manual-subject">Subject</label>
              <select
                id="manual-subject"
                className="pt-select"
                value={activeSubject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {examMeta.targetSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="manual-mins">Duration (minutes)</label>
              <input
                id="manual-mins"
                type="number"
                min="1"
                max="600"
                required
                className="pt-input"
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
              />
            </div>

            <div className="pt-field form-grid-full">
              <label htmlFor="session-note">Topic / Notes (optional)</label>
              <input
                id="session-note"
                type="text"
                className="pt-input"
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                placeholder="e.g., Electrostatics Gauss Law problems"
              />
            </div>

            <div className="form-grid-full">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                Log Study Session
              </button>
            </div>
          </form>
        </section>
      </div>

      <section className="card panel-card">
        <h3 className="panel-title">
          Logged Study Sessions ({studySessions.length})
        </h3>
        {studySessions.length === 0 ? (
          <div className="empty-state">
            No study sessions recorded yet. Start the timer or log a completed
            session above.
          </div>
        ) : (
          <div className="item-list">
            {studySessions.slice(0, 15).map((session) => {
              const ts = toEpochMs(
                session.completedAtMs || session.completedAt || session.createdAt
              );
              return (
                <div key={session.id} className="item-row">
                  <div className="item-row-main">
                    <span className="item-row-title">
                      {session.subject} — {session.durationMinutes} min
                    </span>
                    <div className="item-row-meta">
                      <span className="tag-chip">{session.mode || 'Study'}</span>
                      <span>{session.exam}</span>
                      {session.notes && <span>• {session.notes}</span>}
                      {ts && <span>• {new Date(ts).toLocaleString()}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-action-btn is-danger"
                    onClick={() => setConfirmDelete(session)}
                    aria-label="Delete study session"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Study Session"
        message={`Remove ${confirmDelete?.durationMinutes} min ${confirmDelete?.subject} session?`}
        busy={saving}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setSaving(true);
          try {
            await deleteStudySession(user.uid, confirmDelete.id);
            setConfirmDelete(null);
            setStatusMessage('Deleted study session.');
          } catch (err) {
            setErrorMessage(err.message);
          } finally {
            setSaving(false);
          }
        }}
      />
    </div>
  );
}
