import { useState } from 'react';
import {
  CalendarDays,
  Check,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  addStudentTask,
  deleteStudentTask,
  toggleStudentTask,
  updateStudentTask,
} from '../../services/studentDataService';
import {
  detectWeakTopics,
  generatePersonalizedPlan,
} from '../../utils/studyIntelligence';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

export default function PlannerPage() {
  const { user, role } = useAuth();
  const { selectedExam, examMeta } = useExam();
  const { tasks, mockTests, errorLogs, revisions, syllabusProgress, dataError } =
    useStudentData();

  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));

  const [editingId, setEditingId] = useState('');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(examMeta.targetSubjects[0]);
  const [chapter, setChapter] = useState('');
  const [priority, setPriority] = useState('High');
  const [dueDate, setDueDate] = useState(todayStr);
  const [dueTime, setDueTime] = useState('18:00');

  const [viewMode, setViewMode] = useState('all'); // 'daily' | 'weekly' | 'all'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'completed'
  const [focusDate, setFocusDate] = useState(todayStr);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Study Planner</h2>
        <p className="panel-subtitle">
          Personal study plans are managed by Student accounts.
        </p>
      </div>
    );
  }

  const weakTopics = detectWeakTopics({
    examType: selectedExam,
    mockTests,
    errorLogs,
    syllabusProgressMap: syllabusProgress,
  });

  const planSuggestions = generatePersonalizedPlan({
    examType: selectedExam,
    weakTopics,
    revisions,
    syllabusProgressMap: syllabusProgress,
    existingTasks: tasks,
  });

  function resetForm() {
    setEditingId('');
    setTitle('');
    setChapter('');
    setPriority('High');
    setDueDate(todayStr);
    setDueTime('18:00');
  }

  function startEdit(task) {
    setEditingId(task.id);
    setTitle(task.title || '');
    setSubject(task.subject || examMeta.targetSubjects[0]);
    setChapter(task.chapter || '');
    setPriority(task.priority || 'Medium');
    setDueDate(task.dueDate || todayStr);
    setDueTime(task.dueTime || '');
    setErrorMsg('');
  }

  async function handleSubmitTask(event) {
    event.preventDefault();
    if (!user?.uid) return;
    if (!title.trim()) {
      setErrorMsg('Please enter a task title.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingId) {
        await updateStudentTask(user.uid, editingId, {
          title,
          subject,
          chapter,
          priority,
          dueDate,
          dueTime,
        });
        setStatusMsg('Updated study task.');
      } else {
        await addStudentTask(user.uid, {
          title,
          subject,
          chapter,
          priority,
          dueDate,
          dueTime,
          exam: selectedExam,
          source: 'manual',
        });
        setStatusMsg('Added study task to planner.');
      }
      resetForm();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save task.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddSuggested(suggestion) {
    if (!user?.uid) return;
    setBusy(true);
    setErrorMsg('');
    try {
      await addStudentTask(user.uid, {
        ...suggestion,
        exam: selectedExam,
        source: 'personalized-plan',
      });
      setStatusMsg(`Added "${suggestion.title}" to planner.`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to add recommendation.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle(task) {
    if (!user?.uid) return;
    setErrorMsg('');
    try {
      await toggleStudentTask(user.uid, task.id, !task.completed);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update task status.');
    }
  }

  // Filter by Daily / Weekly / All + Pending / Completed
  const focusMs = Date.parse(`${focusDate}T00:00:00`);
  const weekEndMs = focusMs + 7 * 24 * 60 * 60 * 1000;

  const visibleTasks = tasks.filter((task) => {
    if (statusFilter === 'pending' && task.completed) return false;
    if (statusFilter === 'completed' && !task.completed) return false;

    if (viewMode === 'daily') {
      return task.dueDate === focusDate;
    }
    if (viewMode === 'weekly') {
      if (!task.dueDate) return false;
      const ms = Date.parse(`${task.dueDate}T00:00:00`);
      return ms >= focusMs && ms < weekEndMs;
    }
    return true;
  });

  const pendingCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Study Planner &amp; Personalized Schedule</h2>
          <p>
            {pendingCount} pending • {completedCount} completed. Schedule tasks by
            subject, chapter, date, time, and priority.
          </p>
        </div>

        <div className="tab-row">
          <button
            type="button"
            className={`tab-btn ${viewMode === 'daily' ? 'is-active' : ''}`}
            onClick={() => setViewMode('daily')}
          >
            Daily View
          </button>
          <button
            type="button"
            className={`tab-btn ${viewMode === 'weekly' ? 'is-active' : ''}`}
            onClick={() => setViewMode('weekly')}
          >
            Weekly View
          </button>
          <button
            type="button"
            className={`tab-btn ${viewMode === 'all' ? 'is-active' : ''}`}
            onClick={() => setViewMode('all')}
          >
            All Tasks
          </button>
        </div>
      </section>

      {(errorMsg || dataError) && (
        <div className="status-banner is-error">{errorMsg || dataError}</div>
      )}
      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      <div className="module-grid-2">
        <section className="card panel-card">
          <h3 className="panel-title">
            {editingId ? 'Edit Study Task' : 'Add Study Task'}
          </h3>
          <form className="form-grid" onSubmit={handleSubmitTask}>
            <div className="pt-field form-grid-full">
              <label htmlFor="task-title">Task Title</label>
              <input
                id="task-title"
                type="text"
                required
                className="pt-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Solve 30 Chemical Bonding PYQs"
              />
            </div>

            <div className="pt-field">
              <label htmlFor="task-subject">Subject</label>
              <select
                id="task-subject"
                className="pt-select"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {[...examMeta.targetSubjects, 'Mock Review', 'General'].map(
                  (sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="task-chapter">Chapter (optional)</label>
              <input
                id="task-chapter"
                type="text"
                className="pt-input"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g., Chemical Bonding"
              />
            </div>

            <div className="pt-field">
              <label htmlFor="task-priority">Priority</label>
              <select
                id="task-priority"
                className="pt-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="task-due">Date</label>
              <input
                id="task-due"
                type="date"
                required
                className="pt-input"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className="pt-field form-grid-full">
              <label htmlFor="task-time">Scheduled Time (optional)</label>
              <input
                id="task-time"
                type="time"
                className="pt-input"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
              />
            </div>

            <div className="form-grid-full" style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Plus size={16} />
                <span>{editingId ? 'Save Changes' : 'Add Task'}</span>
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={18} style={{ color: 'var(--accent-primary)' }} />
            <h3 className="panel-title">Personalized Plan ({selectedExam})</h3>
          </div>
          <p className="panel-subtitle">
            Derived automatically from your weak topics, due revisions, and
            high-weightage chapters.
          </p>

          {planSuggestions.length === 0 ? (
            <div className="empty-state">
              All personalized suggestions are already in your planner.
            </div>
          ) : (
            <div className="item-list">
              {planSuggestions.map((item) => (
                <div key={item.title} className="item-row">
                  <div className="item-row-main">
                    <span className="item-row-title">{item.title}</span>
                    <div className="item-row-meta">
                      <span className="tag-chip">{item.subject}</span>
                      <span>{item.reason}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                    disabled={busy}
                    onClick={() => handleAddSuggested(item)}
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="card panel-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h3 className="panel-title">
              Tasks ({visibleTasks.length})
            </h3>
            {viewMode !== 'all' && (
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <CalendarDays size={15} />
                <input
                  type="date"
                  className="pt-input"
                  style={{ width: 'auto', padding: '6px 10px' }}
                  value={focusDate}
                  onChange={(e) => setFocusDate(e.target.value)}
                />
              </label>
            )}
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
        </div>

        {visibleTasks.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginBottom: 10 }}>
              No tasks match this view and status filter.
            </p>
            {viewMode !== 'all' && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setViewMode('all');
                  setStatusFilter('all');
                }}
              >
                Show All Tasks
              </button>
            )}
          </div>
        ) : (
          <div className="item-list">
            {visibleTasks.map((task) => (
              <div key={task.id} className="item-row">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    flex: 1,
                  }}
                >
                  <button
                    type="button"
                    className="task-checkbox"
                    style={
                      task.completed
                        ? {
                            background:
                              'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                            borderColor: 'transparent',
                          }
                        : undefined
                    }
                    onClick={() => handleToggle(task)}
                    aria-label={`Toggle ${task.title}`}
                  >
                    {task.completed && <Check size={14} strokeWidth={3} />}
                  </button>

                  <div className="item-row-main">
                    <span
                      className="item-row-title"
                      style={
                        task.completed
                          ? {
                              textDecoration: 'line-through',
                              color: 'var(--text-muted)',
                            }
                          : undefined
                      }
                    >
                      {task.title}
                    </span>
                    <div className="item-row-meta">
                      <span className="tag-chip">{task.subject}</span>
                      {task.chapter && <span>{task.chapter}</span>}
                      <span className="tag-chip">{task.priority}</span>
                      {task.dueDate && (
                        <span>
                          Due {task.dueDate}
                          {task.dueTime ? ` at ${task.dueTime}` : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="icon-action-btn"
                    onClick={() => startEdit(task)}
                    aria-label={`Edit ${task.title}`}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-action-btn is-danger"
                    onClick={() => setConfirmDelete(task)}
                    aria-label={`Delete ${task.title}`}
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
        title="Delete Study Task"
        message={`Are you sure you want to delete "${confirmDelete?.title}"?`}
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setBusy(true);
          try {
            await deleteStudentTask(user.uid, confirmDelete.id);
            setConfirmDelete(null);
            setStatusMsg('Deleted study task.');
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
