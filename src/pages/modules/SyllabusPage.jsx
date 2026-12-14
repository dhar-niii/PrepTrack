import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  SYLLABUS_TRACKS,
  getCatalogForExam,
} from '../../data/syllabusCatalog';
import {
  addCustomChapter,
  deleteCustomChapter,
  saveChapterProgress,
  updateCustomChapter,
} from '../../services/studentDataService';
import {
  CHAPTER_STAGES,
  calculateChapterCompletion,
  calculateSubjectProgress,
  toEpochMs,
} from '../../utils/metrics';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

const STAGE_LABELS = {
  theory: 'Theory Completed',
  ncert: 'NCERT Completed',
  practice: 'DPP / Practice',
  pyqs: 'PYQs Solved',
  revised: 'Revision Completed',
};

const SUBJECTS_BY_TRACK = {
  'JEE Main': ['Physics', 'Chemistry', 'Mathematics'],
  'JEE Advanced': ['Physics', 'Chemistry', 'Mathematics'],
  NEET: ['Physics', 'Chemistry', 'Biology'],
};

export default function SyllabusPage() {
  const { user, role } = useAuth();
  const { selectedExam } = useExam();
  const { syllabusProgress, customChapters, loading, dataError } =
    useStudentData();

  const [syllabusTrack, setSyllabusTrack] = useState(() =>
    selectedExam === 'NEET' ? 'NEET' : 'JEE Main'
  );
  const [activeSubject, setActiveSubject] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState({});

  const [savingId, setSavingId] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Custom Chapter Add / Edit form
  const [showChapterForm, setShowChapterForm] = useState(false);
  const [editingCustomChapterId, setEditingCustomChapterId] = useState('');
  const [chForm, setChForm] = useState({
    subject: 'Physics',
    unit: '',
    title: '',
    weightage: 'Medium',
    initialTopics: '',
  });

  // Inline custom topic add/edit per chapter
  const [newTopicDrafts, setNewTopicDrafts] = useState({});
  const [editingTopic, setEditingTopic] = useState(null); // { chapterId, topicId, title }

  // Inline personal notes editor per chapter
  const [editingNoteId, setEditingNoteId] = useState('');
  const [noteDraft, setNoteDraft] = useState('');

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Syllabus Tracker</h2>
        <p className="panel-subtitle">
          Individual syllabus editing is available for Student accounts. Teachers
          and Parents can review permitted student progress from the Dashboard.
        </p>
      </div>
    );
  }

  const targetSubjects = SUBJECTS_BY_TRACK[syllabusTrack];
  const effectiveSubject =
    activeSubject === 'All' || targetSubjects.includes(activeSubject)
      ? activeSubject
      : 'All';

  const builtInCatalog = getCatalogForExam(syllabusTrack);
  const trackCustomChapters = customChapters.filter(
    (ch) => ch.exam === syllabusTrack
  );
  const fullCatalog = [...trackCustomChapters, ...builtInCatalog];

  const subjectSummaries = calculateSubjectProgress(
    syllabusTrack,
    syllabusProgress,
    customChapters
  );

  const overallPercent =
    subjectSummaries.length > 0
      ? Math.round(
          subjectSummaries.reduce((sum, s) => sum + s.progress, 0) /
            subjectSummaries.length
        )
      : 0;

  const filteredChapters = fullCatalog.filter((chapter) => {
    const matchesSubject =
      effectiveSubject === 'All' || chapter.subject === effectiveSubject;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      chapter.title.toLowerCase().includes(q) ||
      (chapter.unit || '').toLowerCase().includes(q);
    return matchesSubject && matchesSearch;
  });

  function toggleExpanded(chapterId) {
    setExpandedIds((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  }

  function expandAllFiltered() {
    const next = {};
    filteredChapters.forEach((ch) => {
      next[ch.id] = true;
    });
    setExpandedIds((prev) => ({ ...prev, ...next }));
  }

  function collapseAll() {
    setExpandedIds({});
  }

  async function handleToggleTopic(chapter, topic, isCustomTopic) {
    if (!user?.uid) return;
    setErrorMsg('');
    setStatusMsg('');
    setSavingId(chapter.id);
    const current = syllabusProgress[chapter.id] || {};

    try {
      if (isCustomTopic) {
        const nextCustom = (current.customTopics || []).map((t) =>
          t.id === topic.id ? { ...t, completed: !t.completed } : t
        );
        await saveChapterProgress(user.uid, chapter, { customTopics: nextCustom });
      } else {
        const nextCompletedTopics = {
          ...(current.completedTopics || {}),
          [topic.id]: !current.completedTopics?.[topic.id],
        };
        await saveChapterProgress(user.uid, chapter, {
          completedTopics: nextCompletedTopics,
        });
      }
      setStatusMsg(`Saved topic progress in "${chapter.title}".`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save topic progress.');
    } finally {
      setSavingId('');
    }
  }

  async function handleMarkChapterCompleteToggle(chapter, markComplete) {
    if (!user?.uid) return;
    setErrorMsg('');
    setStatusMsg('');
    setSavingId(chapter.id);
    const current = syllabusProgress[chapter.id] || {};

    try {
      const nextCompletedTopics = { ...(current.completedTopics || {}) };
      for (const t of chapter.topics || []) {
        nextCompletedTopics[t.id] = markComplete;
      }

      const nextCustomTopics = (current.customTopics || []).map((t) => ({
        ...t,
        completed: markComplete,
      }));

      const stageUpdates = {};
      for (const s of CHAPTER_STAGES) {
        stageUpdates[s] = markComplete;
      }

      await saveChapterProgress(user.uid, chapter, {
        completedTopics: nextCompletedTopics,
        customTopics: nextCustomTopics,
        ...stageUpdates,
      });

      setStatusMsg(
        markComplete
          ? `Marked "${chapter.title}" as completed.`
          : `Marked "${chapter.title}" as incomplete.`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update chapter completion.');
    } finally {
      setSavingId('');
    }
  }

  async function handleToggleStage(chapter, stageKey) {
    if (!user?.uid) return;
    setErrorMsg('');
    setStatusMsg('');
    setSavingId(chapter.id);
    const current = syllabusProgress[chapter.id] || {};
    try {
      await saveChapterProgress(user.uid, chapter, {
        [stageKey]: !current[stageKey],
      });
      setStatusMsg(`Saved "${chapter.title}" (${STAGE_LABELS[stageKey]}).`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save chapter progress.');
    } finally {
      setSavingId('');
    }
  }

  async function handleConfidenceChange(chapter, confidence) {
    if (!user?.uid) return;
    setErrorMsg('');
    setStatusMsg('');
    setSavingId(chapter.id);
    try {
      await saveChapterProgress(user.uid, chapter, {
        confidence: confidence ? Number(confidence) : null,
      });
      setStatusMsg(`Updated confidence rating for "${chapter.title}".`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update confidence rating.');
    } finally {
      setSavingId('');
    }
  }

  async function handleAddCustomTopic(event, chapter) {
    event.preventDefault();
    if (!user?.uid) return;
    const topicTitle = String(newTopicDrafts[chapter.id] || '').trim();
    if (!topicTitle) {
      setErrorMsg('Please enter a topic name.');
      return;
    }

    setSavingId(chapter.id);
    setErrorMsg('');
    setStatusMsg('');
    const current = syllabusProgress[chapter.id] || {};
    const nextCustomTopics = [
      ...(current.customTopics || []),
      {
        id: `ct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: topicTitle,
        completed: false,
      },
    ];

    try {
      await saveChapterProgress(user.uid, chapter, {
        customTopics: nextCustomTopics,
      });
      setNewTopicDrafts((prev) => ({ ...prev, [chapter.id]: '' }));
      setStatusMsg(`Added topic "${topicTitle}" to "${chapter.title}".`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to add custom topic.');
    } finally {
      setSavingId('');
    }
  }

  async function handleSaveEditedTopic(chapter) {
    if (!user?.uid || !editingTopic || !editingTopic.title.trim()) return;
    setSavingId(chapter.id);
    setErrorMsg('');
    const current = syllabusProgress[chapter.id] || {};
    const nextCustomTopics = (current.customTopics || []).map((t) =>
      t.id === editingTopic.topicId
        ? { ...t, title: editingTopic.title.trim() }
        : t
    );
    try {
      await saveChapterProgress(user.uid, chapter, {
        customTopics: nextCustomTopics,
      });
      setEditingTopic(null);
      setStatusMsg('Updated custom topic.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update custom topic.');
    } finally {
      setSavingId('');
    }
  }

  async function handleDeleteCustomTopic(chapter, topicId) {
    if (!user?.uid) return;
    setSavingId(chapter.id);
    const current = syllabusProgress[chapter.id] || {};
    const nextCustomTopics = (current.customTopics || []).filter(
      (t) => t.id !== topicId
    );
    await saveChapterProgress(user.uid, chapter, {
      customTopics: nextCustomTopics,
    });
    setStatusMsg('Deleted custom topic.');
    setSavingId('');
  }

  function openNewChapterForm() {
    setEditingCustomChapterId('');
    setChForm({
      subject: targetSubjects[0],
      unit: '',
      title: '',
      weightage: 'Medium',
      initialTopics: '',
    });
    setShowChapterForm(true);
    setErrorMsg('');
  }

  function openEditCustomChapter(chapter) {
    setEditingCustomChapterId(chapter.id);
    setChForm({
      subject: chapter.subject,
      unit: chapter.unit || '',
      title: chapter.title,
      weightage: chapter.weightage || 'Medium',
      initialTopics: (chapter.topics || []).map((t) => t.title).join(', '),
    });
    setShowChapterForm(true);
    setErrorMsg('');
  }

  async function handleSaveCustomChapter(event) {
    event.preventDefault();
    if (!user?.uid || !chForm.title.trim()) {
      setErrorMsg('Chapter title is required.');
      return;
    }

    const parsedTopics = chForm.initialTopics
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((title, idx) => ({
        id: `cc-t-${Date.now()}-${idx}`,
        title,
      }));

    setSavingId('custom-chapter-form');
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingCustomChapterId) {
        await updateCustomChapter(user.uid, editingCustomChapterId, {
          subject: chForm.subject,
          unit: chForm.unit.trim() || 'Custom',
          title: chForm.title.trim(),
          weightage: chForm.weightage,
          topics: parsedTopics,
        });
        setStatusMsg(`Updated custom chapter "${chForm.title.trim()}".`);
      } else {
        const newId = await addCustomChapter(user.uid, {
          exam: syllabusTrack,
          subject: chForm.subject,
          unit: chForm.unit,
          title: chForm.title,
          weightage: chForm.weightage,
          topics: parsedTopics,
        });
        setExpandedIds((prev) => ({ ...prev, [newId]: true }));
        setStatusMsg(`Added custom chapter "${chForm.title.trim()}".`);
      }
      setShowChapterForm(false);
      setEditingCustomChapterId('');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save custom chapter.');
    } finally {
      setSavingId('');
    }
  }

  async function saveChapterNote(chapter) {
    if (!user?.uid) return;
    setErrorMsg('');
    setStatusMsg('');
    setSavingId(chapter.id);
    try {
      await saveChapterProgress(user.uid, chapter, {
        notes: noteDraft.trim(),
      });
      setEditingNoteId('');
      setNoteDraft('');
      setStatusMsg(`Saved personal notes for "${chapter.title}".`);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save chapter notes.');
    } finally {
      setSavingId('');
    }
  }

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>
            Syllabus Tracker ({syllabusTrack}) — {overallPercent}% Overall
          </h2>
          <p>
            Expand chapters to check off individual topics, add custom chapters
            or topics, and track Theory, NCERT, DPP, PYQs, Revision &amp; notes.
          </p>
        </div>

        <div className="tab-row" role="tablist" aria-label="Select exam syllabus">
          {SYLLABUS_TRACKS.map((track) => (
            <button
              key={track}
              type="button"
              role="tab"
              aria-selected={syllabusTrack === track}
              className={`tab-btn ${syllabusTrack === track ? 'is-active' : ''}`}
              onClick={() => {
                setSyllabusTrack(track);
                setActiveSubject('All');
              }}
            >
              {track}
            </button>
          ))}
        </div>
      </section>

      <section className="module-grid-3">
        {subjectSummaries.map((sub) => (
          <div key={sub.id} className="card panel-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <strong>{sub.name}</strong>
              <span style={{ color: '#d8b4fe', fontWeight: 700 }}>
                {sub.progress}%
              </span>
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
            <span className="panel-subtitle">
              {sub.chaptersCompleted} of {sub.totalChapters} chapters at 100%
            </span>
          </div>
        ))}
      </section>

      {(errorMsg || dataError) && (
        <div className="status-banner is-error">{errorMsg || dataError}</div>
      )}
      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openNewChapterForm}
        >
          <Plus size={16} />
          <span>Add Custom Chapter</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={expandAllFiltered}
        >
          Expand All
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={collapseAll}
        >
          Collapse All
        </button>
      </div>

      {showChapterForm && (
        <section className="card panel-card">
          <h3 className="panel-title">
            {editingCustomChapterId
              ? 'Edit Custom Chapter'
              : `Add Custom Chapter (${syllabusTrack})`}
          </h3>
          <form className="form-grid" onSubmit={handleSaveCustomChapter}>
            <div className="pt-field">
              <label htmlFor="cc-sub">Subject</label>
              <select
                id="cc-sub"
                className="pt-select"
                value={chForm.subject}
                onChange={(e) =>
                  setChForm({ ...chForm, subject: e.target.value })
                }
              >
                {targetSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="cc-weight">Weightage</label>
              <select
                id="cc-weight"
                className="pt-select"
                value={chForm.weightage}
                onChange={(e) =>
                  setChForm({ ...chForm, weightage: e.target.value })
                }
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Foundation">Foundation</option>
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="cc-title">Chapter Title</label>
              <input
                id="cc-title"
                type="text"
                required
                className="pt-input"
                value={chForm.title}
                onChange={(e) =>
                  setChForm({ ...chForm, title: e.target.value })
                }
                placeholder="e.g., Experimental Physics"
              />
            </div>

            <div className="pt-field">
              <label htmlFor="cc-unit">Unit (optional)</label>
              <input
                id="cc-unit"
                type="text"
                className="pt-input"
                value={chForm.unit}
                onChange={(e) => setChForm({ ...chForm, unit: e.target.value })}
                placeholder="e.g., Lab Skills"
              />
            </div>

            <div className="pt-field form-grid-full">
              <label htmlFor="cc-topics">
                Topics (comma-separated, optional)
              </label>
              <input
                id="cc-topics"
                type="text"
                className="pt-input"
                value={chForm.initialTopics}
                onChange={(e) =>
                  setChForm({ ...chForm, initialTopics: e.target.value })
                }
                placeholder="e.g., Vernier Calipers, Screw Gauge, Optical Bench"
              />
            </div>

            <div className="form-grid-full" style={{ display: 'flex', gap: 10 }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={savingId === 'custom-chapter-form'}
              >
                {savingId === 'custom-chapter-form'
                  ? 'Saving...'
                  : editingCustomChapterId
                    ? 'Save Chapter Changes'
                    : 'Save Custom Chapter'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowChapterForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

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
          <div className="tab-row" role="tablist" aria-label="Filter by subject">
            {['All', ...targetSubjects].map((subject) => (
              <button
                key={subject}
                type="button"
                role="tab"
                aria-selected={effectiveSubject === subject}
                className={`tab-btn ${
                  effectiveSubject === subject ? 'is-active' : ''
                }`}
                onClick={() => setActiveSubject(subject)}
              >
                {subject}
              </button>
            ))}
          </div>

          <div className="input-wrap" style={{ maxWidth: 280 }}>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chapter or unit..."
              aria-label="Search chapters"
            />
          </div>
        </div>

        {loading ? (
          <div className="empty-state">Loading your syllabus records...</div>
        ) : filteredChapters.length === 0 ? (
          <div className="empty-state">
            <p style={{ marginBottom: 12 }}>
              No chapters match your current search or subject filter.
            </p>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setActiveSubject('All');
                setSearchQuery('');
              }}
            >
              <RotateCcw size={15} />
              <span>Reset Filters</span>
            </button>
          </div>
        ) : (
          <div className="item-list">
            {filteredChapters.map((chapter) => {
              const record = syllabusProgress[chapter.id] || {};
              const pct = calculateChapterCompletion(record, chapter);
              const isComplete = pct === 100;
              const isExpanded = Boolean(expandedIds[chapter.id]);
              const confidence = record.confidence || '';
              const lastMs = toEpochMs(record.lastUpdatedMs || record.updatedAt);
              const isEditingNote = editingNoteId === chapter.id;

              const builtInTopics = (chapter.topics || []).map((t) => ({
                ...t,
                completed: Boolean(record.completedTopics?.[t.id]),
                isCustomTopic: false,
              }));
              const customTopics = (record.customTopics || []).map((t) => ({
                ...t,
                isCustomTopic: true,
              }));
              const allTopics = [...builtInTopics, ...customTopics];

              return (
                <div
                  key={chapter.id}
                  className="item-row"
                  style={{ flexDirection: 'column', gap: 12 }}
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
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        flex: 1,
                        minWidth: 220,
                      }}
                    >
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => toggleExpanded(chapter.id)}
                        aria-expanded={isExpanded}
                        aria-label={
                          isExpanded
                            ? `Collapse ${chapter.title}`
                            : `Expand ${chapter.title}`
                        }
                      >
                        {isExpanded ? (
                          <ChevronDown size={18} />
                        ) : (
                          <ChevronRight size={18} />
                        )}
                      </button>

                      <div className="item-row-main">
                        <span
                          className="item-row-title"
                          style={{ cursor: 'pointer' }}
                          onClick={() => toggleExpanded(chapter.id)}
                        >
                          {chapter.title}
                        </span>
                        <div className="item-row-meta">
                          <span className="tag-chip">{chapter.subject}</span>
                          <span>{chapter.unit}</span>
                          {chapter.isCustom && (
                            <span className="tag-chip is-success">Custom</span>
                          )}
                          <span
                            className={`tag-chip ${
                              chapter.weightage === 'High' ? 'is-warning' : ''
                            }`}
                          >
                            {chapter.weightage} Weightage
                          </span>
                          <span>
                            {allTopics.filter((t) => t.completed).length}/
                            {allTopics.length} topics
                          </span>
                          {lastMs && (
                            <span>
                              • Updated {new Date(lastMs).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <button
                        type="button"
                        className={`btn ${
                          isComplete ? 'btn-secondary' : 'btn-primary'
                        }`}
                        style={{ padding: '6px 11px', fontSize: '0.78rem' }}
                        disabled={savingId === chapter.id}
                        onClick={() =>
                          handleMarkChapterCompleteToggle(chapter, !isComplete)
                        }
                      >
                        <CheckCircle2 size={14} />
                        <span>
                          {isComplete ? 'Mark Incomplete' : 'Mark Completed'}
                        </span>
                      </button>

                      {chapter.isCustom && (
                        <>
                          <button
                            type="button"
                            className="icon-action-btn"
                            onClick={() => openEditCustomChapter(chapter)}
                            aria-label={`Edit ${chapter.title}`}
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-action-btn is-danger"
                            onClick={() =>
                              setConfirmDelete({
                                title: 'Delete Custom Chapter',
                                message: `Delete custom chapter "${chapter.title}"?`,
                                onConfirm: async () => {
                                  await deleteCustomChapter(
                                    user.uid,
                                    chapter.id
                                  );
                                  setStatusMsg(
                                    `Deleted custom chapter "${chapter.title}".`
                                  );
                                },
                              })
                            }
                            aria-label={`Delete ${chapter.title}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </>
                      )}

                      <strong
                        style={{
                          color: '#d8b4fe',
                          minWidth: 44,
                          textAlign: 'right',
                        }}
                      >
                        {pct}%
                      </strong>
                    </div>
                  </div>

                  {/* Chapter Progress Bar */}
                  <div className="progress-track" style={{ height: 6 }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${pct}%`,
                        background:
                          'linear-gradient(90deg, var(--accent-secondary), var(--accent-primary))',
                      }}
                    />
                  </div>

                  {isExpanded && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        paddingTop: 6,
                        width: '100%',
                      }}
                    >
                      {/* Topic Checklist */}
                      <div className="item-list">
                        {allTopics.map((topic) => {
                          const isEditingThisTopic =
                            editingTopic?.chapterId === chapter.id &&
                            editingTopic?.topicId === topic.id;

                          return (
                            <div
                              key={topic.id}
                              className="item-row"
                              style={{ padding: '9px 12px' }}
                            >
                              {isEditingThisTopic ? (
                                <div
                                  style={{
                                    display: 'flex',
                                    gap: 8,
                                    width: '100%',
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  <input
                                    type="text"
                                    className="pt-input"
                                    style={{ flex: 1, minWidth: 180 }}
                                    value={editingTopic.title}
                                    onChange={(e) =>
                                      setEditingTopic({
                                        ...editingTopic,
                                        title: e.target.value,
                                      })
                                    }
                                  />
                                  <button
                                    type="button"
                                    className="btn btn-primary"
                                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                    onClick={() => handleSaveEditedTopic(chapter)}
                                  >
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary"
                                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                                    onClick={() => setEditingTopic(null)}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <label
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 10,
                                      cursor: 'pointer',
                                      flex: 1,
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={topic.completed}
                                      disabled={savingId === chapter.id}
                                      onChange={() =>
                                        handleToggleTopic(
                                          chapter,
                                          topic,
                                          topic.isCustomTopic
                                        )
                                      }
                                    />
                                    <span
                                      style={{
                                        fontSize: '0.88rem',
                                        textDecoration: topic.completed
                                          ? 'line-through'
                                          : 'none',
                                        color: topic.completed
                                          ? 'var(--text-muted)'
                                          : 'var(--text-primary)',
                                      }}
                                    >
                                      {topic.title}
                                    </span>
                                  </label>

                                  {topic.isCustomTopic && (
                                    <div style={{ display: 'flex', gap: 4 }}>
                                      <button
                                        type="button"
                                        className="icon-action-btn"
                                        onClick={() =>
                                          setEditingTopic({
                                            chapterId: chapter.id,
                                            topicId: topic.id,
                                            title: topic.title,
                                          })
                                        }
                                        aria-label={`Edit ${topic.title}`}
                                      >
                                        <Edit3 size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        className="icon-action-btn is-danger"
                                        onClick={() =>
                                          setConfirmDelete({
                                            title: 'Delete Custom Topic',
                                            message: `Delete topic "${topic.title}" from "${chapter.title}"?`,
                                            onConfirm: () =>
                                              handleDeleteCustomTopic(
                                                chapter,
                                                topic.id
                                              ),
                                          })
                                        }
                                        aria-label={`Delete ${topic.title}`}
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    </div>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Add Custom Topic Form */}
                      <form
                        onSubmit={(e) => handleAddCustomTopic(e, chapter)}
                        style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
                      >
                        <input
                          type="text"
                          className="pt-input"
                          style={{ flex: 1, minWidth: 200 }}
                          value={newTopicDrafts[chapter.id] || ''}
                          onChange={(e) =>
                            setNewTopicDrafts((prev) => ({
                              ...prev,
                              [chapter.id]: e.target.value,
                            }))
                          }
                          placeholder="Add a custom topic to this chapter..."
                        />
                        <button
                          type="submit"
                          className="btn btn-secondary"
                          disabled={savingId === chapter.id}
                          style={{ padding: '8px 12px', fontSize: '0.82rem' }}
                        >
                          <Plus size={14} />
                          <span>Add Topic</span>
                        </button>
                      </form>

                      {/* 5 Stage Toggles + Confidence + Notes */}
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 8,
                          alignItems: 'center',
                        }}
                      >
                        {CHAPTER_STAGES.map((stage) => {
                          const checked = Boolean(record[stage]);
                          return (
                            <button
                              key={stage}
                              type="button"
                              disabled={savingId === chapter.id}
                              onClick={() => handleToggleStage(chapter, stage)}
                              className={`tab-btn ${checked ? 'is-active' : ''}`}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                padding: '6px 12px',
                              }}
                            >
                              {checked && <Check size={13} />}
                              <span>{STAGE_LABELS[stage]}</span>
                            </button>
                          );
                        })}

                        <select
                          className="pt-select"
                          style={{ width: 'auto', padding: '6px 10px' }}
                          value={confidence}
                          disabled={savingId === chapter.id}
                          aria-label={`Confidence for ${chapter.title}`}
                          onChange={(e) =>
                            handleConfidenceChange(chapter, e.target.value)
                          }
                        >
                          <option value="">Confidence: Not rated</option>
                          <option value="1">1 - Weak</option>
                          <option value="2">2 - Shaky</option>
                          <option value="3">3 - Okay</option>
                          <option value="4">4 - Good</option>
                          <option value="5">5 - Strong</option>
                        </select>

                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                          onClick={() => {
                            if (isEditingNote) {
                              setEditingNoteId('');
                              setNoteDraft('');
                            } else {
                              setEditingNoteId(chapter.id);
                              setNoteDraft(record.notes || '');
                            }
                          }}
                        >
                          <Edit3 size={13} />
                          <span>
                            {record.notes ? 'Edit Note' : 'Add Note'}
                          </span>
                        </button>
                      </div>

                      {record.notes && !isEditingNote && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 8,
                            padding: '8px 12px',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(168, 85, 247, 0.08)',
                            fontSize: '0.84rem',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <StickyNote
                            size={14}
                            style={{
                              color: 'var(--accent-primary)',
                              marginTop: 2,
                            }}
                          />
                          <span>{record.notes}</span>
                        </div>
                      )}

                      {isEditingNote && (
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          <textarea
                            className="pt-textarea"
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Add personal chapter reminders, weak subtopics, or formula notes..."
                          />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                              disabled={savingId === chapter.id}
                              onClick={() => saveChapterNote(chapter)}
                            >
                              Save Note
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary"
                              style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                              onClick={() => {
                                setEditingNoteId('');
                                setNoteDraft('');
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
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
        title={confirmDelete?.title}
        message={confirmDelete?.message}
        busy={Boolean(savingId)}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete?.onConfirm) return;
          try {
            await confirmDelete.onConfirm();
            setConfirmDelete(null);
          } catch (err) {
            setErrorMsg(err.message);
          }
        }}
      />
    </div>
  );
}
