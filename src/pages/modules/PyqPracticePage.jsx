import { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ClipboardList,
  Plus,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import { DPP_BANK, PRACTICE_QUESTIONS } from '../../data/practiceBank';
import {
  addCustomPyqQuestion,
  addPyqLog,
  deleteCustomPyqQuestion,
  deletePyqLog,
  saveDppAttempt,
  savePyqAttempt,
} from '../../services/studentDataService';
import { calculateDppStats, calculatePyqStats } from '../../utils/metrics';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

const EXAM_FILTERS = ['All', 'JEE Main', 'JEE Advanced', 'NEET'];
const SUBJECT_FILTERS = ['All', 'Physics', 'Chemistry', 'Mathematics', 'Biology'];

function isAnswerMatch(userInput, correctAnswer) {
  return (
    String(userInput || '').trim().toLowerCase() ===
    String(correctAnswer || '').trim().toLowerCase()
  );
}

export default function PyqPracticePage() {
  const { user, role } = useAuth();
  const { selectedExam } = useExam();
  const { pyqAttempts, customQuestions, pyqLogs, dppAttempts, dataError } =
    useStudentData();

  const [activeTab, setActiveTab] = useState('questions'); // 'questions' | 'dpp'

  // Question filters
  const [examFilter, setExamFilter] = useState('All');
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [chapterFilter, setChapterFilter] = useState('All');
  const [sourceFilter, setSourceFilter] = useState('All'); // 'All' | 'Practice Question' | 'Verified PYQ'
  const [statusFilter, setStatusFilter] = useState('All'); // 'All' | 'Unattempted' | 'Correct' | 'Incorrect' | 'Review'
  const [draftAnswers, setDraftAnswers] = useState({});

  // Verified PYQ creator form
  const [showAddPyq, setShowAddPyq] = useState(false);
  const [newPyq, setNewPyq] = useState({
    exam: selectedExam === 'NEET' ? 'NEET' : 'JEE Main',
    year: '2024',
    subject: 'Physics',
    chapter: '',
    prompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctKey: 'A',
    explanation: '',
  });

  // Manual book PYQ log
  const [showBookLog, setShowBookLog] = useState(false);
  const [bookLog, setBookLog] = useState({
    exam: selectedExam === 'NEET' ? 'NEET' : 'JEE Main',
    subject: 'Physics',
    chapter: '',
    yearRange: '2019-2024',
    attempted: '20',
    correct: '15',
  });

  // DPP state
  const [dppDifficulty, setDppDifficulty] = useState('All');
  const [activeDpp, setActiveDpp] = useState(null);
  const [dppAnswers, setDppAnswers] = useState({});
  const [dppResult, setDppResult] = useState(null);
  const [revisitIncorrectOnly, setRevisitIncorrectOnly] = useState(false);

  // Feedback & Delete confirmation
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmState, setConfirmState] = useState(null);

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">PYQ Practice &amp; DPP Bank</h2>
        <p className="panel-subtitle">
          Interactive PYQ &amp; DPP solving is available for Student accounts.
        </p>
      </div>
    );
  }

  const allQuestions = [
    ...customQuestions.map((q) => ({
      ...q,
      sourceType: q.verifiedPyq ? 'Verified PYQ' : 'Practice Question',
      isCustom: true,
    })),
    ...PRACTICE_QUESTIONS.map((q) => ({ ...q, isCustom: false })),
  ];

  const availableChapters = [
    'All',
    ...new Set(
      allQuestions
        .filter(
          (q) =>
            (examFilter === 'All' || q.exam === examFilter) &&
            (subjectFilter === 'All' || q.subject === subjectFilter)
        )
        .map((q) => q.chapter)
    ),
  ];

  const filteredQuestions = allQuestions.filter((q) => {
    if (examFilter !== 'All' && q.exam !== examFilter) return false;
    if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
    if (chapterFilter !== 'All' && q.chapter !== chapterFilter) return false;
    if (sourceFilter !== 'All' && q.sourceType !== sourceFilter) return false;

    const attempt = pyqAttempts[q.id];
    if (statusFilter === 'Unattempted' && attempt?.attempted) return false;
    if (statusFilter === 'Correct' && !(attempt?.attempted && attempt?.isCorrect))
      return false;
    if (
      statusFilter === 'Incorrect' &&
      !(attempt?.attempted && !attempt?.isCorrect)
    )
      return false;
    if (statusFilter === 'Review' && !attempt?.markedForReview) return false;
    return true;
  });

  const pyqStats = calculatePyqStats(pyqAttempts, pyqLogs);
  const dppStats = calculateDppStats(dppAttempts);

  async function handleSubmitQuestion(question) {
    if (!user?.uid) return;
    const chosen = draftAnswers[question.id];
    if (!chosen || !String(chosen).trim()) {
      setErrorMsg('Please select or enter an answer before submitting.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    const correct = isAnswerMatch(chosen, question.correctAnswer);
    const prev = pyqAttempts[question.id] || {};
    try {
      await savePyqAttempt(user.uid, question.id, {
        exam: question.exam,
        subject: question.subject,
        chapter: question.chapter,
        selectedAnswer: chosen,
        attempted: true,
        isCorrect: correct,
        markedForReview: Boolean(prev.markedForReview),
      });
      setStatusMsg(
        correct
          ? 'Correct answer saved!'
          : 'Answer saved. Review the solution below.'
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save question attempt.');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleReview(question) {
    if (!user?.uid) return;
    setErrorMsg('');
    const prev = pyqAttempts[question.id] || {};
    try {
      await savePyqAttempt(user.uid, question.id, {
        exam: question.exam,
        subject: question.subject,
        chapter: question.chapter,
        selectedAnswer: prev.selectedAnswer ?? null,
        attempted: Boolean(prev.attempted),
        isCorrect: Boolean(prev.isCorrect),
        markedForReview: !prev.markedForReview,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update review flag.');
    }
  }

  async function handleAddVerifiedPyq(event) {
    event.preventDefault();
    if (!user?.uid) return;
    const options = [
      newPyq.optA.trim(),
      newPyq.optB.trim(),
      newPyq.optC.trim(),
      newPyq.optD.trim(),
    ];
    if (options.some((o) => !o)) {
      setErrorMsg('Please fill in all four options A, B, C, and D.');
      return;
    }
    const keyIdx = { A: 0, B: 1, C: 2, D: 3 }[newPyq.correctKey];

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await addCustomPyqQuestion(user.uid, {
        exam: newPyq.exam,
        year: newPyq.year,
        subject: newPyq.subject,
        chapter: newPyq.chapter,
        verifiedPyq: true,
        type: 'mcq',
        prompt: newPyq.prompt,
        options,
        correctAnswer: options[keyIdx],
        explanation: newPyq.explanation,
      });
      setNewPyq({
        ...newPyq,
        chapter: '',
        prompt: '',
        optA: '',
        optB: '',
        optC: '',
        optD: '',
        explanation: '',
      });
      setShowAddPyq(false);
      setStatusMsg('Verified PYQ added to your question bank.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save PYQ.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddBookLog(event) {
    event.preventDefault();
    if (!user?.uid) return;
    const att = Number(bookLog.attempted);
    const cor = Number(bookLog.correct);
    if (cor > att) {
      setErrorMsg('Correct count cannot exceed attempted questions.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    try {
      await addPyqLog(user.uid, bookLog);
      setBookLog({ ...bookLog, chapter: '' });
      setShowBookLog(false);
      setStatusMsg('Book PYQ set logged.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save book PYQ log.');
    } finally {
      setBusy(false);
    }
  }

  function startDpp(dpp, incorrectOnlyIds = null) {
    const scopedQuestions = incorrectOnlyIds?.length
      ? dpp.questions.filter((q) => incorrectOnlyIds.includes(q.id))
      : dpp.questions;

    setActiveDpp({
      ...dpp,
      title: incorrectOnlyIds?.length
        ? `${dpp.title} (Incorrect Review)`
        : dpp.title,
      questions: scopedQuestions,
    });
    setDppAnswers({});
    setDppResult(null);
    setRevisitIncorrectOnly(false);
    setErrorMsg('');
    setStatusMsg('');
  }

  async function handleSubmitDpp() {
    if (!user?.uid || !activeDpp) return;
    const questions = activeDpp.questions;
    let correctCount = 0;
    const incorrectIds = [];

    for (const q of questions) {
      if (isAnswerMatch(dppAnswers[q.id], q.correctAnswer)) {
        correctCount += 1;
      } else {
        incorrectIds.push(q.id);
      }
    }

    const accuracy = Math.round((correctCount / questions.length) * 100);
    setBusy(true);
    setErrorMsg('');
    try {
      await saveDppAttempt(user.uid, {
        dppId: activeDpp.id,
        dppTitle: activeDpp.title,
        exam: activeDpp.exam,
        subject: activeDpp.subject,
        chapter: activeDpp.chapter,
        answers: dppAnswers,
        incorrectQuestionIds: incorrectIds,
        score: correctCount,
        totalQuestions: questions.length,
        accuracy,
      });
      setDppResult({
        submitted: true,
        score: correctCount,
        total: questions.length,
        accuracy,
        incorrectQuestionIds: incorrectIds,
      });
      setStatusMsg(
        `Submitted ${activeDpp.title}: ${correctCount}/${questions.length} (${accuracy}%).`
      );
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save DPP attempt.');
    } finally {
      setBusy(false);
    }
  }

  const filteredDpps = DPP_BANK.filter((dpp) => {
    if (examFilter !== 'All' && dpp.exam !== examFilter) return false;
    if (subjectFilter !== 'All' && dpp.subject !== subjectFilter) return false;
    if (dppDifficulty !== 'All' && dpp.difficulty !== dppDifficulty) return false;
    return true;
  });

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>PYQ Practice &amp; DPP Question Bank</h2>
          <p>
            Practice Questions: {pyqStats.totalAttempted} attempted (
            {pyqStats.accuracy}% accuracy, {pyqStats.markedForReview} marked for
            review) • DPPs: {dppStats.attemptsCount} attempt(s) (
            {dppStats.avgAccuracy}% avg).
          </p>
        </div>

        <div className="tab-row" role="tablist" aria-label="Practice mode">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'questions'}
            className={`tab-btn ${activeTab === 'questions' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('questions')}
          >
            PYQ &amp; Practice Questions
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dpp'}
            className={`tab-btn ${activeTab === 'dpp' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('dpp')}
          >
            DPP Question Bank ({DPP_BANK.length})
          </button>
        </div>
      </section>

      {(errorMsg || dataError) && (
        <div className="status-banner is-error">{errorMsg || dataError}</div>
      )}
      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      {/* Shared Exam & Subject Filters */}
      <section className="card panel-card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div className="tab-row">
            {EXAM_FILTERS.map((ex) => (
              <button
                key={ex}
                type="button"
                className={`tab-btn ${examFilter === ex ? 'is-active' : ''}`}
                onClick={() => {
                  setExamFilter(ex);
                  setChapterFilter('All');
                }}
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="tab-row">
            {SUBJECT_FILTERS.map((sub) => (
              <button
                key={sub}
                type="button"
                className={`tab-btn ${subjectFilter === sub ? 'is-active' : ''}`}
                onClick={() => {
                  setSubjectFilter(sub);
                  setChapterFilter('All');
                }}
              >
                {sub}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'questions' && (
          <div className="form-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="pt-field">
              <label htmlFor="pyq-ch-filter">Chapter</label>
              <select
                id="pyq-ch-filter"
                className="pt-select"
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
              >
                {availableChapters.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="pyq-src-filter">Question Label</label>
              <select
                id="pyq-src-filter"
                className="pt-select"
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
              >
                <option value="All">All (Practice + Verified PYQs)</option>
                <option value="Practice Question">Practice Questions Only</option>
                <option value="Verified PYQ">Verified PYQs Only</option>
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="pyq-status-filter">Attempt Status</label>
              <select
                id="pyq-status-filter"
                className="pt-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Questions</option>
                <option value="Unattempted">Unattempted</option>
                <option value="Correct">Correct</option>
                <option value="Incorrect">Incorrect</option>
                <option value="Review">Marked for Review</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {activeTab === 'questions' ? (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowAddPyq((v) => !v)}
            >
              <Plus size={16} />
              <span>{showAddPyq ? 'Close PYQ Form' : 'Add Verified PYQ'}</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowBookLog((v) => !v)}
            >
              <ClipboardList size={16} />
              <span>{showBookLog ? 'Close Book Log' : 'Log Offline PYQ Set'}</span>
            </button>
          </div>

          {showAddPyq && (
            <section className="card panel-card">
              <h3 className="panel-title">Add Verified Previous-Year Question</h3>
              <p className="panel-subtitle">
                Only label a question with an exam and year after verifying it
                from an official paper. Built-in items are honestly labeled as
                Practice Questions.
              </p>

              <form className="form-grid" onSubmit={handleAddVerifiedPyq}>
                <div className="pt-field">
                  <label htmlFor="new-pyq-exam">Verified Exam</label>
                  <select
                    id="new-pyq-exam"
                    className="pt-select"
                    value={newPyq.exam}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, exam: e.target.value })
                    }
                  >
                    <option value="JEE Main">JEE Main</option>
                    <option value="JEE Advanced">JEE Advanced</option>
                    <option value="NEET">NEET</option>
                  </select>
                </div>

                <div className="pt-field">
                  <label htmlFor="new-pyq-year">Verified Year</label>
                  <input
                    id="new-pyq-year"
                    type="number"
                    min="1990"
                    max="2026"
                    required
                    className="pt-input"
                    value={newPyq.year}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, year: e.target.value })
                    }
                  />
                </div>

                <div className="pt-field">
                  <label htmlFor="new-pyq-sub">Subject</label>
                  <select
                    id="new-pyq-sub"
                    className="pt-select"
                    value={newPyq.subject}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, subject: e.target.value })
                    }
                  >
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Biology">Biology</option>
                  </select>
                </div>

                <div className="pt-field">
                  <label htmlFor="new-pyq-ch">Chapter</label>
                  <input
                    id="new-pyq-ch"
                    type="text"
                    required
                    className="pt-input"
                    value={newPyq.chapter}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, chapter: e.target.value })
                    }
                    placeholder="e.g., Electrostatics"
                  />
                </div>

                <div className="pt-field form-grid-full">
                  <label htmlFor="new-pyq-prompt">Question Text</label>
                  <textarea
                    id="new-pyq-prompt"
                    required
                    className="pt-textarea"
                    value={newPyq.prompt}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, prompt: e.target.value })
                    }
                  />
                </div>

                <div className="pt-field">
                  <label htmlFor="opt-a">Option A</label>
                  <input
                    id="opt-a"
                    type="text"
                    required
                    className="pt-input"
                    value={newPyq.optA}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, optA: e.target.value })
                    }
                  />
                </div>
                <div className="pt-field">
                  <label htmlFor="opt-b">Option B</label>
                  <input
                    id="opt-b"
                    type="text"
                    required
                    className="pt-input"
                    value={newPyq.optB}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, optB: e.target.value })
                    }
                  />
                </div>
                <div className="pt-field">
                  <label htmlFor="opt-c">Option C</label>
                  <input
                    id="opt-c"
                    type="text"
                    required
                    className="pt-input"
                    value={newPyq.optC}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, optC: e.target.value })
                    }
                  />
                </div>
                <div className="pt-field">
                  <label htmlFor="opt-d">Option D</label>
                  <input
                    id="opt-d"
                    type="text"
                    required
                    className="pt-input"
                    value={newPyq.optD}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, optD: e.target.value })
                    }
                  />
                </div>

                <div className="pt-field">
                  <label htmlFor="new-pyq-key">Correct Option</label>
                  <select
                    id="new-pyq-key"
                    className="pt-select"
                    value={newPyq.correctKey}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, correctKey: e.target.value })
                    }
                  >
                    <option value="A">Option A</option>
                    <option value="B">Option B</option>
                    <option value="C">Option C</option>
                    <option value="D">Option D</option>
                  </select>
                </div>

                <div className="pt-field form-grid-full">
                  <label htmlFor="new-pyq-exp">Solution / Explanation</label>
                  <textarea
                    id="new-pyq-exp"
                    required
                    className="pt-textarea"
                    value={newPyq.explanation}
                    onChange={(e) =>
                      setNewPyq({ ...newPyq, explanation: e.target.value })
                    }
                  />
                </div>

                <div className="form-grid-full" style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    Save Verified PYQ
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowAddPyq(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          {showBookLog && (
            <section className="card panel-card">
              <h3 className="panel-title">Log Offline PYQ Book Set</h3>
              <form className="form-grid" onSubmit={handleAddBookLog}>
                <div className="pt-field">
                  <label htmlFor="book-exam">Exam</label>
                  <select
                    id="book-exam"
                    className="pt-select"
                    value={bookLog.exam}
                    onChange={(e) =>
                      setBookLog({ ...bookLog, exam: e.target.value })
                    }
                  >
                    <option value="JEE Main">JEE Main</option>
                    <option value="JEE Advanced">JEE Advanced</option>
                    <option value="NEET">NEET</option>
                  </select>
                </div>
                <div className="pt-field">
                  <label htmlFor="book-sub">Subject</label>
                  <select
                    id="book-sub"
                    className="pt-select"
                    value={bookLog.subject}
                    onChange={(e) =>
                      setBookLog({ ...bookLog, subject: e.target.value })
                    }
                  >
                    <option value="Physics">Physics</option>
                    <option value="Chemistry">Chemistry</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Biology">Biology</option>
                  </select>
                </div>
                <div className="pt-field">
                  <label htmlFor="book-ch">Chapter</label>
                  <input
                    id="book-ch"
                    type="text"
                    required
                    className="pt-input"
                    value={bookLog.chapter}
                    onChange={(e) =>
                      setBookLog({ ...bookLog, chapter: e.target.value })
                    }
                  />
                </div>
                <div className="pt-field">
                  <label htmlFor="book-yr">Year Range</label>
                  <input
                    id="book-yr"
                    type="text"
                    required
                    className="pt-input"
                    value={bookLog.yearRange}
                    onChange={(e) =>
                      setBookLog({ ...bookLog, yearRange: e.target.value })
                    }
                  />
                </div>
                <div className="pt-field">
                  <label htmlFor="book-att">Attempted</label>
                  <input
                    id="book-att"
                    type="number"
                    min="1"
                    required
                    className="pt-input"
                    value={bookLog.attempted}
                    onChange={(e) =>
                      setBookLog({ ...bookLog, attempted: e.target.value })
                    }
                  />
                </div>
                <div className="pt-field">
                  <label htmlFor="book-cor">Correct</label>
                  <input
                    id="book-cor"
                    type="number"
                    min="0"
                    required
                    className="pt-input"
                    value={bookLog.correct}
                    onChange={(e) =>
                      setBookLog({ ...bookLog, correct: e.target.value })
                    }
                  />
                </div>
                <div className="form-grid-full" style={{ display: 'flex', gap: 10 }}>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    Save Set Log
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowBookLog(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          <section className="card panel-card">
            <h3 className="panel-title">
              Questions ({filteredQuestions.length})
            </h3>

            {filteredQuestions.length === 0 ? (
              <div className="empty-state">
                <p style={{ marginBottom: 12 }}>
                  No questions match your current filters.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setExamFilter('All');
                    setSubjectFilter('All');
                    setChapterFilter('All');
                    setSourceFilter('All');
                    setStatusFilter('All');
                  }}
                >
                  <RotateCcw size={15} />
                  <span>Reset Filters</span>
                </button>
              </div>
            ) : (
              <div className="item-list">
                {filteredQuestions.map((q) => {
                  const attempt = pyqAttempts[q.id];
                  const selected =
                    draftAnswers[q.id] ?? attempt?.selectedAnswer ?? '';

                  return (
                    <article
                      key={q.id}
                      className="item-row"
                      style={{ flexDirection: 'column', gap: 12 }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          width: '100%',
                          justifyContent: 'space-between',
                          gap: 10,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div className="item-row-meta">
                          <span
                            className={`tag-chip ${
                              q.verifiedPyq ? 'is-success' : ''
                            }`}
                          >
                            {q.verifiedPyq && q.year
                              ? `Verified PYQ • ${q.exam} ${q.year}`
                              : `${q.sourceType} • ${q.exam}`}
                          </span>
                          <span className="tag-chip">{q.subject}</span>
                          <span>{q.chapter}</span>
                        </div>

                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className={`tab-btn ${
                              attempt?.markedForReview ? 'is-active' : ''
                            }`}
                            style={{ padding: '5px 10px', fontSize: '0.76rem' }}
                            onClick={() => handleToggleReview(q)}
                          >
                            <Bookmark size={12} style={{ marginRight: 4 }} />
                            {attempt?.markedForReview ? 'Marked for Review' : 'Mark Review'}
                          </button>
                          {q.isCustom && (
                            <button
                              type="button"
                              className="icon-action-btn is-danger"
                              aria-label="Delete custom PYQ"
                              onClick={() =>
                                setConfirmState({
                                  title: 'Delete Verified PYQ',
                                  message:
                                    'Remove this question from your custom PYQ bank?',
                                  onConfirm: async () => {
                                    await deleteCustomPyqQuestion(user.uid, q.id);
                                    setStatusMsg('Deleted custom PYQ.');
                                  },
                                })
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>

                      <p style={{ fontWeight: 600, fontSize: '0.96rem' }}>
                        {q.prompt}
                      </p>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                          gap: 8,
                          width: '100%',
                        }}
                      >
                        {q.options.map((opt) => {
                          const isChosen = selected === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setDraftAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: opt,
                                }))
                              }
                              className={`role-option ${
                                isChosen ? 'is-selected' : ''
                              }`}
                              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                          disabled={busy}
                          onClick={() => handleSubmitQuestion(q)}
                        >
                          Check &amp; Save Answer
                        </button>

                        {attempt?.attempted && (
                          <span
                            className={`tag-chip ${
                              attempt.isCorrect ? 'is-success' : 'is-danger'
                            }`}
                          >
                            {attempt.isCorrect ? (
                              <>
                                <CheckCircle2 size={13} /> Correct
                              </>
                            ) : (
                              <>
                                <XCircle size={13} /> Incorrect (Answer:{' '}
                                {q.correctAnswer})
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      {attempt?.attempted && (
                        <div className="status-banner" style={{ width: '100%' }}>
                          <strong>Solution:</strong> {q.explanation}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {pyqLogs.length > 0 && (
            <section className="card panel-card">
              <h3 className="panel-title">Offline Book PYQ Logs ({pyqLogs.length})</h3>
              <div className="item-list">
                {pyqLogs.map((log) => {
                  const acc = log.attempted
                    ? Math.round((log.correct / log.attempted) * 100)
                    : 0;
                  return (
                    <div key={log.id} className="item-row">
                      <div className="item-row-main">
                        <span className="item-row-title">{log.chapter}</span>
                        <div className="item-row-meta">
                          <span className="tag-chip">{log.exam}</span>
                          <span className="tag-chip">{log.subject}</span>
                          <span>{log.yearRange}</span>
                          <span className="tag-chip is-success">
                            {log.correct}/{log.attempted} ({acc}%)
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-action-btn is-danger"
                        aria-label={`Delete ${log.chapter}`}
                        onClick={() =>
                          setConfirmState({
                            title: 'Delete PYQ Log',
                            message: `Delete offline PYQ log for "${log.chapter}"?`,
                            onConfirm: async () => {
                              await deletePyqLog(user.uid, log.id);
                              setStatusMsg('Deleted PYQ log.');
                            },
                          })
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      ) : (
        /* DPP QUESTION BANK TAB */
        <>
          {activeDpp ? (
            <section className="card panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <div>
                  <h3 className="panel-title">{activeDpp.title}</h3>
                  <p className="panel-subtitle">
                    {activeDpp.exam} • {activeDpp.subject} • {activeDpp.chapter} •{' '}
                    {activeDpp.difficulty}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setActiveDpp(null);
                    setDppResult(null);
                  }}
                >
                  Back to DPP List
                </button>
              </div>

              {dppResult?.submitted && (
                <div className="status-banner">
                  <strong>
                    Score: {dppResult.score} / {dppResult.total} (
                    {dppResult.accuracy}%)
                  </strong>
                  {dppResult.incorrectQuestionIds.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ marginLeft: 12, padding: '5px 10px', fontSize: '0.78rem' }}
                      onClick={() => setRevisitIncorrectOnly((v) => !v)}
                    >
                      {revisitIncorrectOnly
                        ? 'Show All Questions'
                        : `Revisit Incorrect (${dppResult.incorrectQuestionIds.length})`}
                    </button>
                  )}
                </div>
              )}

              <div className="item-list">
                {activeDpp.questions
                  .filter((q) =>
                    revisitIncorrectOnly && dppResult?.incorrectQuestionIds
                      ? dppResult.incorrectQuestionIds.includes(q.id)
                      : true
                  )
                  .map((q, idx) => {
                    const userVal = dppAnswers[q.id] || '';
                    const isCorrect = isAnswerMatch(userVal, q.correctAnswer);

                    return (
                      <div
                        key={q.id}
                        className="item-row"
                        style={{ flexDirection: 'column', gap: 10 }}
                      >
                        <span className="item-row-title">
                          Q{idx + 1}. {q.prompt}
                        </span>

                        {q.type === 'numerical' ? (
                          <input
                            type="text"
                            className="pt-input"
                            style={{ maxWidth: 240 }}
                            disabled={Boolean(dppResult?.submitted)}
                            value={userVal}
                            onChange={(e) =>
                              setDppAnswers((prev) => ({
                                ...prev,
                                [q.id]: e.target.value,
                              }))
                            }
                            placeholder="Enter numerical answer"
                          />
                        ) : (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns:
                                'repeat(auto-fit, minmax(220px, 1fr))',
                              gap: 8,
                              width: '100%',
                            }}
                          >
                            {q.options.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                disabled={Boolean(dppResult?.submitted)}
                                onClick={() =>
                                  setDppAnswers((prev) => ({
                                    ...prev,
                                    [q.id]: opt,
                                  }))
                                }
                                className={`role-option ${
                                  userVal === opt ? 'is-selected' : ''
                                }`}
                                style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        )}

                        {dppResult?.submitted && (
                          <div
                            className={`status-banner ${
                              isCorrect ? '' : 'is-error'
                            }`}
                            style={{ width: '100%' }}
                          >
                            <strong>
                              {isCorrect
                                ? 'Correct'
                                : `Incorrect • Answer Key: ${q.correctAnswer}`}
                            </strong>{' '}
                            — {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {!dppResult?.submitted && (
                <div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={busy}
                    onClick={handleSubmitDpp}
                  >
                    Submit DPP &amp; Save Score
                  </button>
                </div>
              )}
            </section>
          ) : (
            <>
              <section className="card panel-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                  <h3 className="panel-title">
                    Daily Practice Problems ({filteredDpps.length})
                  </h3>
                  <div className="tab-row">
                    {['All', 'Easy', 'Medium', 'Hard'].map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        className={`tab-btn ${
                          dppDifficulty === diff ? 'is-active' : ''
                        }`}
                        onClick={() => setDppDifficulty(diff)}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredDpps.length === 0 ? (
                  <div className="empty-state">
                    <p style={{ marginBottom: 12 }}>
                      No DPPs match the selected filters.
                    </p>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setExamFilter('All');
                        setSubjectFilter('All');
                        setDppDifficulty('All');
                      }}
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <div className="module-grid-2">
                    {filteredDpps.map((dpp) => {
                      const latest = dppAttempts.find((a) => a.dppId === dpp.id);
                      return (
                        <article key={dpp.id} className="item-row" style={{ flexDirection: 'column', gap: 12 }}>
                          <div className="item-row-main">
                            <span className="item-row-title">{dpp.title}</span>
                            <div className="item-row-meta">
                              <span className="tag-chip">{dpp.exam}</span>
                              <span className="tag-chip">{dpp.subject}</span>
                              <span className="tag-chip is-warning">
                                {dpp.difficulty}
                              </span>
                              <span>{dpp.questions.length} questions</span>
                            </div>
                          </div>

                          {latest && (
                            <span className="tag-chip is-success">
                              Last Attempt: {latest.score}/{latest.totalQuestions}{' '}
                              ({latest.accuracy}%)
                            </span>
                          )}

                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-primary"
                              style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                              onClick={() => startDpp(dpp)}
                            >
                              {latest ? 'Re-attempt DPP' : 'Start DPP'}
                            </button>
                            {latest?.incorrectQuestionIds?.length > 0 && (
                              <button
                                type="button"
                                className="btn btn-secondary"
                                style={{ padding: '8px 14px', fontSize: '0.84rem' }}
                                onClick={() =>
                                  startDpp(dpp, latest.incorrectQuestionIds)
                                }
                              >
                                Revisit Incorrect ({latest.incorrectQuestionIds.length})
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {dppAttempts.length > 0 && (
                <section className="card panel-card">
                  <h3 className="panel-title">
                    Saved DPP Attempts ({dppAttempts.length})
                  </h3>
                  <div className="item-list">
                    {dppAttempts.map((att) => (
                      <div key={att.id} className="item-row">
                        <div className="item-row-main">
                          <span className="item-row-title">{att.dppTitle}</span>
                          <div className="item-row-meta">
                            <span className="tag-chip">{att.exam}</span>
                            <span className="tag-chip">{att.subject}</span>
                            <span className="tag-chip is-success">
                              Score: {att.score}/{att.totalQuestions} (
                              {att.accuracy}%)
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        busy={busy}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState?.onConfirm) return;
          setBusy(true);
          try {
            await confirmState.onConfirm();
            setConfirmState(null);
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
