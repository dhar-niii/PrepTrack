import { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  addErrorLog,
  deleteErrorLog,
  toggleErrorResolved,
  updateErrorLog,
} from '../../services/studentDataService';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

export default function ErrorLogPage() {
  const { user, role } = useAuth();
  const { selectedExam, examMeta } = useExam();
  const { errorLogs, dataError } = useStudentData();

  const [editingId, setEditingId] = useState('');
  const [subject, setSubject] = useState(examMeta.targetSubjects[0]);
  const [chapter, setChapter] = useState('');
  const [questionTopic, setQuestionTopic] = useState('');
  const [errorType, setErrorType] = useState('Conceptual');
  const [mistakeNote, setMistakeNote] = useState('');
  const [takeaway, setTakeaway] = useState('');

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'unresolved' | 'resolved'
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Error Log</h2>
        <p className="panel-subtitle">
          Mistake notebooks are managed by Student accounts.
        </p>
      </div>
    );
  }

  function resetForm() {
    setEditingId('');
    setChapter('');
    setQuestionTopic('');
    setErrorType('Conceptual');
    setMistakeNote('');
    setTakeaway('');
  }

  function startEdit(entry) {
    setEditingId(entry.id);
    setSubject(entry.subject || examMeta.targetSubjects[0]);
    setChapter(entry.chapter || '');
    setQuestionTopic(entry.questionTopic || '');
    setErrorType(entry.errorType || 'Conceptual');
    setMistakeNote(entry.mistakeNote || '');
    setTakeaway(entry.takeaway || '');
    setErrorMsg('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!user?.uid || !chapter.trim() || !takeaway.trim()) {
      setErrorMsg('Chapter and correct concept/solution are required.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingId) {
        await updateErrorLog(user.uid, editingId, {
          subject,
          chapter: chapter.trim(),
          questionTopic: (questionTopic || chapter).trim(),
          errorType,
          mistakeNote: mistakeNote.trim(),
          takeaway: takeaway.trim(),
        });
        setStatusMsg('Updated error log entry.');
      } else {
        await addErrorLog(user.uid, {
          exam: selectedExam,
          subject,
          chapter,
          questionTopic,
          errorType,
          mistakeNote,
          takeaway,
        });
        setStatusMsg('Added mistake to Error Log.');
      }
      resetForm();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save error entry.');
    } finally {
      setBusy(false);
    }
  }

  async function handleIncrementRepeat(entry) {
    if (!user?.uid) return;
    setErrorMsg('');
    try {
      await updateErrorLog(user.uid, entry.id, {
        repeatCount: Number(entry.repeatCount || 1) + 1,
        resolved: false,
      });
      setStatusMsg(`Recorded repeated mistake on "${entry.chapter}".`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  const filtered = errorLogs.filter((e) => {
    if (statusFilter === 'unresolved') return !e.resolved;
    if (statusFilter === 'resolved') return Boolean(e.resolved);
    return true;
  });

  const repeatedCount = errorLogs.filter(
    (e) => Number(e.repeatCount || 1) > 1
  ).length;

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Error Log (Mistake Notebook)</h2>
          <p>
            {errorLogs.length} mistakes recorded • {repeatedCount} repeated
            patterns flagged for weak-topic review.
          </p>
        </div>

        <div className="tab-row">
          {['all', 'unresolved', 'resolved'].map((st) => (
            <button
              key={st}
              type="button"
              className={`tab-btn ${statusFilter === st ? 'is-active' : ''}`}
              onClick={() => setStatusFilter(st)}
              style={{ textTransform: 'capitalize' }}
            >
              {st}
            </button>
          ))}
        </div>
      </section>

      {(errorMsg || dataError) && (
        <div className="status-banner is-error">{errorMsg || dataError}</div>
      )}
      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      <section className="card panel-card">
        <h3 className="panel-title">
          {editingId ? 'Edit Error Entry' : 'Record New Mistake'}
        </h3>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="pt-field">
            <label htmlFor="err-subject">Subject</label>
            <select
              id="err-subject"
              className="pt-select"
              value={subject}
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
            <label htmlFor="err-type">Error Category</label>
            <select
              id="err-type"
              className="pt-select"
              value={errorType}
              onChange={(e) => setErrorType(e.target.value)}
            >
              <option value="Conceptual">Conceptual Gap</option>
              <option value="Formula">Formula Forgotten</option>
              <option value="Calculation">Calculation Error</option>
              <option value="Misread">Question Misread</option>
            </select>
          </div>

          <div className="pt-field">
            <label htmlFor="err-chapter">Chapter</label>
            <input
              id="err-chapter"
              type="text"
              required
              className="pt-input"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="e.g., Rotational Motion"
            />
          </div>

          <div className="pt-field">
            <label htmlFor="err-qtopic">Question or Specific Topic</label>
            <input
              id="err-qtopic"
              type="text"
              className="pt-input"
              value={questionTopic}
              onChange={(e) => setQuestionTopic(e.target.value)}
              placeholder="e.g., Rolling without slipping on rough incline"
            />
          </div>

          <div className="pt-field form-grid-full">
            <label htmlFor="err-mistake">What Mistake Happened?</label>
            <input
              id="err-mistake"
              type="text"
              className="pt-input"
              value={mistakeNote}
              onChange={(e) => setMistakeNote(e.target.value)}
              placeholder="e.g., Forgot I/(mR^2) term in acceleration formula"
            />
          </div>

          <div className="pt-field form-grid-full">
            <label htmlFor="err-takeaway">Correct Concept / Solution</label>
            <textarea
              id="err-takeaway"
              required
              className="pt-textarea"
              value={takeaway}
              onChange={(e) => setTakeaway(e.target.value)}
              placeholder="Write the exact correct concept, formula, or solution step..."
            />
          </div>

          <div className="form-grid-full" style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Plus size={16} />
              <span>{editingId ? 'Save Changes' : 'Save to Error Log'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card panel-card">
        <h3 className="panel-title">Recorded Mistakes ({filtered.length})</h3>
        {filtered.length === 0 ? (
          <div className="empty-state">
            {errorLogs.length === 0
              ? 'No mistakes logged yet.'
              : `No ${statusFilter} mistakes found.`}
          </div>
        ) : (
          <div className="item-list">
            {filtered.map((entry) => (
              <div key={entry.id} className="item-row">
                <div className="item-row-main">
                  <span className="item-row-title">
                    {entry.questionTopic || entry.chapter}
                  </span>
                  {entry.mistakeNote && (
                    <p style={{ fontSize: '0.84rem', color: '#fca5a5' }}>
                      Mistake: {entry.mistakeNote}
                    </p>
                  )}
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                    Solution: {entry.takeaway}
                  </p>
                  <div className="item-row-meta">
                    <span className="tag-chip">{entry.subject}</span>
                    <span>{entry.chapter}</span>
                    <span className="tag-chip is-warning">{entry.errorType}</span>
                    <span className="tag-chip">
                      Repeated: {entry.repeatCount || 1}x
                    </span>
                    <span
                      className={`tag-chip ${
                        entry.resolved ? 'is-success' : 'is-danger'
                      }`}
                    >
                      {entry.resolved ? 'Resolved' : 'Unresolved'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 10px', fontSize: '0.78rem' }}
                    onClick={() => handleIncrementRepeat(entry)}
                    title="Mark repeated mistake"
                  >
                    <Repeat size={13} />
                    <span>+1 Repeat</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 10px', fontSize: '0.78rem' }}
                    onClick={() =>
                      toggleErrorResolved(user.uid, entry.id, !entry.resolved)
                    }
                  >
                    <CheckCircle2 size={13} />
                    <span>{entry.resolved ? 'Reopen' : 'Resolve'}</span>
                  </button>
                  <button
                    type="button"
                    className="icon-action-btn"
                    onClick={() => startEdit(entry)}
                    aria-label={`Edit ${entry.chapter}`}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-action-btn is-danger"
                    onClick={() => setConfirmDelete(entry)}
                    aria-label={`Delete ${entry.chapter}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Error Entry"
        message={`Delete error log for "${confirmDelete?.questionTopic || confirmDelete?.chapter}"?`}
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setBusy(true);
          try {
            await deleteErrorLog(user.uid, confirmDelete.id);
            setConfirmDelete(null);
            setStatusMsg('Deleted error entry.');
          } catch (err) {
            setErrorMsg(err.message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
