import { useState } from 'react';
import { CheckCircle2, Edit3, History, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  deleteRevisionEntry,
  updateRevisionEntry,
  upsertRevisionEntry,
} from '../../services/studentDataService';
import { toEpochMs } from '../../utils/metrics';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

export default function RevisionPage() {
  const { user, role } = useAuth();
  const { selectedExam, examMeta } = useExam();
  const { revisions, dataError } = useStudentData();

  const [editingId, setEditingId] = useState('');
  const [subject, setSubject] = useState(examMeta.targetSubjects[0]);
  const [chapterTitle, setChapterTitle] = useState('');
  const [confidence, setConfidence] = useState('3');
  const [customNextDate, setCustomNextDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [expandedHistoryId, setExpandedHistoryId] = useState('');

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Revision Hub</h2>
        <p className="panel-subtitle">
          Spaced repetition tracking is available for Student accounts.
        </p>
      </div>
    );
  }

  function resetForm() {
    setEditingId('');
    setChapterTitle('');
    setConfidence('3');
    setCustomNextDate('');
  }

  function startEdit(item) {
    setEditingId(item.id);
    setSubject(item.subject || examMeta.targetSubjects[0]);
    setChapterTitle(item.chapterTitle || '');
    setConfidence(String(item.confidence || 3));
    const nextMs = toEpochMs(item.nextRevisionAt);
    setCustomNextDate(
      nextMs ? new Date(nextMs).toISOString().slice(0, 10) : ''
    );
    setErrorMsg('');
  }

  async function handleSaveRevision(event) {
    event.preventDefault();
    if (!user?.uid || !chapterTitle.trim()) {
      setErrorMsg('Chapter / topic title is required.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingId) {
        const nextMs = customNextDate
          ? Date.parse(`${customNextDate}T09:00:00`)
          : undefined;
        await updateRevisionEntry(user.uid, editingId, {
          subject,
          chapterTitle: chapterTitle.trim(),
          confidence: Number(confidence),
          ...(nextMs ? { nextRevisionAt: nextMs } : {}),
        });
        setStatusMsg('Updated revision topic.');
      } else {
        await upsertRevisionEntry(user.uid, {
          exam: selectedExam,
          subject,
          chapterTitle,
          confidence: Number(confidence),
          customNextDate,
        });
        setStatusMsg('Added topic to Revision Hub.');
      }
      setNowMs(Date.now());
      resetForm();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save revision topic.');
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkCompleted(item) {
    if (!user?.uid) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await upsertRevisionEntry(user.uid, {
        ...item,
        markCompleted: true,
        completed: true,
      });
      setNowMs(Date.now());
      setStatusMsg(
        `Completed revision pass for "${item.chapterTitle}" and scheduled next review.`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to mark revision completed.');
    } finally {
      setBusy(false);
    }
  }

  const filtered = revisions.filter((item) => {
    if (statusFilter === 'pending') return !item.completed;
    if (statusFilter === 'completed') return Boolean(item.completed);
    return true;
  });

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Revision Hub (Spaced Repetition)</h2>
          <p>
            Schedule topics with custom dates or confidence-based intervals (+3d,
            +7d, +21d), mark passes complete, and track full revision history.
          </p>
        </div>

        <div className="tab-row">
          {['all', 'pending', 'completed'].map((st) => (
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
          {editingId ? 'Edit Revision Topic' : 'Add Topic for Revision'}
        </h3>
        <form className="form-grid" onSubmit={handleSaveRevision}>
          <div className="pt-field">
            <label htmlFor="rev-subject">Subject</label>
            <select
              id="rev-subject"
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
            <label htmlFor="rev-confidence">Confidence Level</label>
            <select
              id="rev-confidence"
              className="pt-select"
              value={confidence}
              onChange={(e) => setConfidence(e.target.value)}
            >
              <option value="1">1 - Needs review in 3 days</option>
              <option value="2">2 - Needs review in 3 days</option>
              <option value="3">3 - Review in 7 days</option>
              <option value="4">4 - Review in 21 days</option>
              <option value="5">5 - Strong (21 days)</option>
            </select>
          </div>

          <div className="pt-field">
            <label htmlFor="rev-chapter">Topic / Chapter Title</label>
            <input
              id="rev-chapter"
              type="text"
              required
              className="pt-input"
              value={chapterTitle}
              onChange={(e) => setChapterTitle(e.target.value)}
              placeholder="e.g., Coordination Compounds"
            />
          </div>

          <div className="pt-field">
            <label htmlFor="rev-next-date">
              Next Revision Date (optional custom override)
            </label>
            <input
              id="rev-next-date"
              type="date"
              className="pt-input"
              value={customNextDate}
              onChange={(e) => setCustomNextDate(e.target.value)}
            />
          </div>

          <div className="form-grid-full" style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Plus size={16} />
              <span>{editingId ? 'Save Changes' : 'Add Revision Topic'}</span>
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
        <h3 className="panel-title">Revision Queue ({filtered.length})</h3>
        {filtered.length === 0 ? (
          <div className="empty-state">
            {revisions.length === 0
              ? 'No revision topics added yet. Add a topic above.'
              : `No ${statusFilter} revisions found.`}
          </div>
        ) : (
          <div className="item-list">
            {filtered.map((item) => {
              const nextMs = toEpochMs(item.nextRevisionAt);
              const isDue = nextMs !== null && nextMs <= nowMs;
              const history = item.history || [];
              const showHistory = expandedHistoryId === item.id;

              return (
                <div
                  key={item.id}
                  className="item-row"
                  style={{ flexDirection: 'column', gap: 10 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      width: '100%',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    <div className="item-row-main">
                      <span className="item-row-title">{item.chapterTitle}</span>
                      <div className="item-row-meta">
                        <span className="tag-chip">{item.subject}</span>
                        <span
                          className={`tag-chip ${
                            item.completed
                              ? 'is-success'
                              : isDue
                                ? 'is-danger'
                                : 'is-warning'
                          }`}
                        >
                          {item.completed
                            ? `Completed • Next ${new Date(nextMs).toLocaleDateString()}`
                            : isDue
                              ? 'Due Now'
                              : `Scheduled ${new Date(nextMs).toLocaleDateString()}`}
                        </span>
                        <span>
                          Passes: {item.revisionCount || 0} • Confidence{' '}
                          {item.confidence}/5
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                        disabled={busy}
                        onClick={() => handleMarkCompleted(item)}
                      >
                        <CheckCircle2 size={14} />
                        <span>
                          {item.completed ? 'Revise Again' : 'Mark Completed'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '7px 10px', fontSize: '0.8rem' }}
                        onClick={() =>
                          setExpandedHistoryId(showHistory ? '' : item.id)
                        }
                      >
                        <History size={14} />
                        <span>History ({history.length})</span>
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => startEdit(item)}
                        aria-label={`Edit ${item.chapterTitle}`}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn is-danger"
                        onClick={() => setConfirmDelete(item)}
                        aria-label={`Delete ${item.chapterTitle}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {showHistory && (
                    <div className="status-banner" style={{ width: '100%' }}>
                      {history.length === 0 ? (
                        <span>No completed revision passes recorded yet.</span>
                      ) : (
                        <ul style={{ paddingLeft: 18 }}>
                          {history.map((h, i) => (
                            <li key={`${item.id}-h-${i}`}>
                              Revised on{' '}
                              {new Date(h.revisedAtMs).toLocaleString()} (Confidence{' '}
                              {h.confidence}/5)
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Revision Topic"
        message={`Delete "${confirmDelete?.chapterTitle}" from Revision Hub?`}
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setBusy(true);
          try {
            await deleteRevisionEntry(user.uid, confirmDelete.id);
            setConfirmDelete(null);
            setStatusMsg('Deleted revision topic.');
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
