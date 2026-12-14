import { useState } from 'react';
import { Edit3, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  addStudentNote,
  deleteStudentNote,
  updateStudentNote,
} from '../../services/studentDataService';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

export default function NotesPage() {
  const { user, role } = useAuth();
  const { selectedExam, examMeta } = useExam();
  const { notes, dataError } = useStudentData();

  const [editingId, setEditingId] = useState('');
  const [subject, setSubject] = useState(examMeta.targetSubjects[0]);
  const [chapter, setChapter] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Formula &amp; Notes</h2>
        <p className="panel-subtitle">
          Personal formula sheets and revision notes belong to Student accounts.
        </p>
      </div>
    );
  }

  function resetForm() {
    setEditingId('');
    setChapter('');
    setTitle('');
    setContent('');
  }

  function startEdit(note) {
    setEditingId(note.id);
    setSubject(note.subject || examMeta.targetSubjects[0]);
    setChapter(note.chapter || '');
    setTitle(note.title || '');
    setContent(note.content || '');
    setErrorMsg('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!user?.uid || !title.trim() || !content.trim()) {
      setErrorMsg('Title and note content are required.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingId) {
        await updateStudentNote(user.uid, editingId, {
          subject,
          chapter: chapter || 'General',
          title,
          content,
        });
        setStatusMsg('Updated formula/note card.');
      } else {
        await addStudentNote(user.uid, {
          exam: selectedExam,
          subject,
          chapter: chapter || 'General',
          title,
          content,
        });
        setStatusMsg('Saved new formula/note card.');
      }
      resetForm();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save note.');
    } finally {
      setBusy(false);
    }
  }

  const filtered = notes.filter((n) => {
    if (subjectFilter !== 'All' && n.subject !== subjectFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      n.chapter.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q)
    );
  });

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Formula Sheets &amp; Short Notes</h2>
          <p>
            Create, edit, organize by subject &amp; chapter, and search your
            saved formula cards.
          </p>
        </div>

        <div className="tab-row">
          {['All', ...examMeta.targetSubjects].map((sub) => (
            <button
              key={sub}
              type="button"
              className={`tab-btn ${subjectFilter === sub ? 'is-active' : ''}`}
              onClick={() => setSubjectFilter(sub)}
            >
              {sub}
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
          {editingId ? 'Edit Formula / Note Card' : 'Create Formula / Note Card'}
        </h3>
        <form className="form-grid" onSubmit={handleSubmit}>
          <div className="pt-field">
            <label htmlFor="note-subject">Subject</label>
            <select
              id="note-subject"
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
            <label htmlFor="note-chapter">Chapter</label>
            <input
              id="note-chapter"
              type="text"
              className="pt-input"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="e.g., Ray Optics"
            />
          </div>

          <div className="pt-field form-grid-full">
            <label htmlFor="note-title">Title</label>
            <input
              id="note-title"
              type="text"
              required
              className="pt-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Lens Maker Formula & Sign Convention"
            />
          </div>

          <div className="pt-field form-grid-full">
            <label htmlFor="note-content">Formula / Key Points</label>
            <textarea
              id="note-content"
              required
              className="pt-textarea"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write formulas, exceptions, or key NCERT lines..."
            />
          </div>

          <div className="form-grid-full" style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Plus size={16} />
              <span>{editingId ? 'Save Changes' : 'Save Note'}</span>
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
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <h3 className="panel-title">Saved Notes ({filtered.length})</h3>
          <div className="input-wrap" style={{ maxWidth: 260 }}>
            <Search size={15} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginBottom: 10 }}>
              {notes.length === 0
                ? 'No notes saved yet.'
                : 'No notes match your search or subject filter.'}
            </p>
            {notes.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSubjectFilter('All');
                  setSearch('');
                }}
              >
                <RotateCcw size={14} />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        ) : (
          <div className="module-grid-2">
            {filtered.map((note) => (
              <article
                key={note.id}
                className="item-row"
                style={{ flexDirection: 'column' }}
              >
                <div
                  style={{
                    display: 'flex',
                    width: '100%',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <div>
                    <h4 className="item-row-title">{note.title}</h4>
                    <div className="item-row-meta">
                      <span className="tag-chip">{note.subject}</span>
                      <span>{note.chapter}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="icon-action-btn"
                      onClick={() => startEdit(note)}
                      aria-label={`Edit ${note.title}`}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-action-btn is-danger"
                      onClick={() => setConfirmDelete(note)}
                      aria-label={`Delete ${note.title}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <p
                  style={{
                    fontSize: '0.88rem',
                    color: 'var(--text-secondary)',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {note.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Note"
        message={`Delete "${confirmDelete?.title}" permanently?`}
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setBusy(true);
          try {
            await deleteStudentNote(user.uid, confirmDelete.id);
            setConfirmDelete(null);
            setStatusMsg('Deleted note.');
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
