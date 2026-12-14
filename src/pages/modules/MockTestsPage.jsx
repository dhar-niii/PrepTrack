import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Edit3,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  addMockTest,
  addStudentTask,
  deleteMockTest,
  saveMockAttempt,
  updateMockTest,
} from '../../services/studentDataService';
import { calculateMockAverage } from '../../utils/metrics';
import { detectWeakTopics } from '../../utils/studyIntelligence';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

function emptyQuestion() {
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    subject: 'Physics',
    topic: '',
    prompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctKey: 'A',
    explanation: '',
  };
}

export default function MockTestsPage() {
  const { user, role } = useAuth();
  const { selectedExam } = useExam();
  const { mockTests, mockAttempts, errorLogs, syllabusProgress, dataError } =
    useStudentData();

  const [mode, setMode] = useState('list'); // 'list' | 'builder' | 'runner' | 'result'

  // Test Builder state
  const [editingTestId, setEditingTestId] = useState('');
  const [title, setTitle] = useState('');
  const [examTrack, setExamTrack] = useState(
    selectedExam === 'NEET' ? 'NEET' : 'JEE Main'
  );
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [correctMarks, setCorrectMarks] = useState('4');
  const [incorrectMarks, setIncorrectMarks] = useState('-1');
  const [unattemptedMarks, setUnattemptedMarks] = useState('0');
  const [questions, setQuestions] = useState([emptyQuestion()]);

  // Active Timed Test Runner state
  const [runningTest, setRunningTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [activeAttemptResult, setActiveAttemptResult] = useState(null);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Countdown timer when running a mock test
  useEffect(() => {
    if (mode !== 'runner' || !runningTest || secondsRemaining <= 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [mode, runningTest, secondsRemaining]);

  if (role !== 'student') {
    return (
      <div className="card panel-card">
        <h2 className="panel-title">Mock Tests</h2>
        <p className="panel-subtitle">
          Mock test creation and timed attempts are available for Student
          accounts.
        </p>
      </div>
    );
  }

  const allScores = [...mockAttempts, ...mockTests.filter((m) => m.maxMarks > 0)];
  const mockSummary = calculateMockAverage(allScores, selectedExam);
  const weakTopics = detectWeakTopics({
    examType: selectedExam,
    mockTests: [...mockAttempts, ...mockTests],
    errorLogs,
    syllabusProgressMap: syllabusProgress,
  });

  function openNewBuilder() {
    setEditingTestId('');
    setTitle('');
    setExamTrack(selectedExam === 'NEET' ? 'NEET' : 'JEE Main');
    setDurationMinutes('60');
    setCorrectMarks('4');
    setIncorrectMarks('-1');
    setUnattemptedMarks('0');
    setQuestions([emptyQuestion()]);
    setErrorMsg('');
    setMode('builder');
  }

  function openEditBuilder(test) {
    setEditingTestId(test.id);
    setTitle(test.title || '');
    setExamTrack(test.exam || 'JEE Main');
    setDurationMinutes(String(test.durationMinutes || 60));
    setCorrectMarks(String(test.markingScheme?.correct ?? 4));
    setIncorrectMarks(String(test.markingScheme?.incorrect ?? -1));
    setUnattemptedMarks(String(test.markingScheme?.unattempted ?? 0));
    setQuestions(
      test.questions?.length
        ? test.questions.map((q) => ({
            id: q.id,
            subject: q.subject || 'Physics',
            topic: q.topic || '',
            prompt: q.prompt || '',
            optA: q.options?.[0] || '',
            optB: q.options?.[1] || '',
            optC: q.options?.[2] || '',
            optD: q.options?.[3] || '',
            correctKey:
              ['A', 'B', 'C', 'D'][
                Math.max(0, (q.options || []).indexOf(q.correctAnswer))
              ] || 'A',
            explanation: q.explanation || '',
          }))
        : [emptyQuestion()]
    );
    setErrorMsg('');
    setMode('builder');
  }

  function updateQuestionField(idx, field, val) {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, [field]: val } : q))
    );
  }

  async function handleSaveTest(event) {
    event.preventDefault();
    if (!user?.uid) return;
    if (!title.trim()) {
      setErrorMsg('Test title is required.');
      return;
    }

    const formattedQuestions = [];
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      const opts = [q.optA.trim(), q.optB.trim(), q.optC.trim(), q.optD.trim()];
      if (!q.prompt.trim() || opts.some((o) => !o)) {
        setErrorMsg(`Question #${i + 1} needs prompt and all 4 options.`);
        return;
      }
      const keyIndex = { A: 0, B: 1, C: 2, D: 3 }[q.correctKey];
      formattedQuestions.push({
        id: q.id,
        subject: q.subject,
        topic: q.topic.trim() || q.subject,
        prompt: q.prompt.trim(),
        options: opts,
        correctAnswer: opts[keyIndex],
        explanation: q.explanation.trim(),
      });
    }

    const scheme = {
      correct: Number(correctMarks),
      incorrect: Number(incorrectMarks),
      unattempted: Number(unattemptedMarks),
    };
    const maxMarks = formattedQuestions.length * scheme.correct;

    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (editingTestId) {
        await updateMockTest(user.uid, editingTestId, {
          title: title.trim(),
          exam: examTrack,
          durationMinutes: Number(durationMinutes),
          markingScheme: scheme,
          questions: formattedQuestions,
          maxMarks,
        });
        setStatusMsg('Updated mock test.');
      } else {
        await addMockTest(user.uid, {
          title,
          exam: examTrack,
          durationMinutes: Number(durationMinutes),
          markingScheme: scheme,
          questions: formattedQuestions,
          maxMarks,
          score: 0,
        });
        setStatusMsg('Created mock test. Click Start Test to attempt it!');
      }
      setMode('list');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save mock test.');
    } finally {
      setBusy(false);
    }
  }

  function startTest(test) {
    if (!test.questions?.length) {
      setErrorMsg('Add at least one question before starting this test.');
      return;
    }
    setRunningTest(test);
    setAnswers({});
    setSecondsRemaining(Number(test.durationMinutes || 60) * 60);
    setActiveAttemptResult(null);
    setErrorMsg('');
    setMode('runner');
  }

  async function handleSubmitTest() {
    if (!user?.uid || !runningTest) return;

    const scheme = runningTest.markingScheme || {
      correct: 4,
      incorrect: -1,
      unattempted: 0,
    };
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    const missedTopics = new Set();

    for (const q of runningTest.questions) {
      const chosen = answers[q.id];
      if (!chosen) {
        unattemptedCount += 1;
      } else if (chosen === q.correctAnswer) {
        correctCount += 1;
      } else {
        incorrectCount += 1;
        if (q.topic) missedTopics.add(q.topic);
      }
    }

    const score =
      correctCount * scheme.correct +
      incorrectCount * scheme.incorrect +
      unattemptedCount * scheme.unattempted;
    const maxMarks = runningTest.questions.length * scheme.correct;
    const attemptedTotal = correctCount + incorrectCount;
    const accuracy =
      attemptedTotal > 0 ? Math.round((correctCount / attemptedTotal) * 100) : 0;
    const totalSeconds = Number(runningTest.durationMinutes || 60) * 60;
    const timeSpentSeconds = Math.max(0, totalSeconds - secondsRemaining);

    setBusy(true);
    setErrorMsg('');
    try {
      const payload = {
        testId: runningTest.id,
        testTitle: runningTest.title,
        exam: runningTest.exam,
        markingScheme: scheme,
        answers,
        score,
        maxMarks,
        correctCount,
        incorrectCount,
        unattemptedCount,
        accuracy,
        timeSpentSeconds,
        weakTopics: Array.from(missedTopics),
        questions: runningTest.questions,
      };
      await saveMockAttempt(user.uid, payload);
      await updateMockTest(user.uid, runningTest.id, {
        score,
        maxMarks,
        accuracy,
        weakTopics: Array.from(missedTopics),
      });
      setActiveAttemptResult(payload);
      setStatusMsg(
        `Submitted "${runningTest.title}": ${score} / ${maxMarks} (${accuracy}% accuracy).`
      );
      setMode('result');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to submit mock test.');
    } finally {
      setBusy(false);
    }
  }

  function viewPastAttempt(attempt) {
    const matchedTest = mockTests.find((t) => t.id === attempt.testId);
    setActiveAttemptResult({
      ...attempt,
      questions: matchedTest?.questions || [],
    });
    setMode('result');
  }

  async function handleQueueWeakTopic(weak) {
    if (!user?.uid) return;
    try {
      await addStudentTask(user.uid, {
        title: `Revise weak topic: ${weak.topic}`,
        subject: weak.subject,
        priority: 'High',
        exam: selectedExam,
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000)
          .toISOString()
          .slice(0, 10),
        source: 'weak-topic-detector',
      });
      setStatusMsg(`Added "${weak.topic}" to Study Planner.`);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  const mm = String(Math.floor(secondsRemaining / 60)).padStart(2, '0');
  const ss = String(secondsRemaining % 60).padStart(2, '0');

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Mock Tests &amp; Timed Assessment</h2>
          <p>
            {mockSummary.count === 0
              ? 'Create mock tests with custom marking schemes, run timed attempts, and review solutions.'
              : `Average across ${mockSummary.count} attempt(s): ${mockSummary.avgScore} / ${mockSummary.avgMaxMarks} (${mockSummary.avgPercent}%).`}
          </p>
        </div>

        {mode === 'list' ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={openNewBuilder}
          >
            <Plus size={16} />
            <span>Create Mock Test</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setMode('list')}
          >
            Back to Mock Tests
          </button>
        )}
      </section>

      {(errorMsg || dataError) && (
        <div className="status-banner is-error">{errorMsg || dataError}</div>
      )}
      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      {mode === 'builder' && (
        <section className="card panel-card">
          <h3 className="panel-title">
            {editingTestId ? 'Edit Mock Test' : 'Create New Mock Test'}
          </h3>
          <form className="module-stack" onSubmit={handleSaveTest}>
            <div className="form-grid">
              <div className="pt-field form-grid-full">
                <label htmlFor="mt-title">Test Title</label>
                <input
                  id="mt-title"
                  type="text"
                  required
                  className="pt-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., JEE Main Physics Unit Test #1"
                />
              </div>

              <div className="pt-field">
                <label htmlFor="mt-exam">Exam Pattern</label>
                <select
                  id="mt-exam"
                  className="pt-select"
                  value={examTrack}
                  onChange={(e) => setExamTrack(e.target.value)}
                >
                  <option value="JEE Main">JEE Main</option>
                  <option value="JEE Advanced">JEE Advanced</option>
                  <option value="NEET">NEET</option>
                </select>
              </div>

              <div className="pt-field">
                <label htmlFor="mt-dur">Duration (minutes)</label>
                <input
                  id="mt-dur"
                  type="number"
                  min="1"
                  max="360"
                  required
                  className="pt-input"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
              </div>

              <div className="pt-field">
                <label htmlFor="mt-pos">Marks for Correct (+)</label>
                <input
                  id="mt-pos"
                  type="number"
                  step="0.5"
                  required
                  className="pt-input"
                  value={correctMarks}
                  onChange={(e) => setCorrectMarks(e.target.value)}
                />
              </div>

              <div className="pt-field">
                <label htmlFor="mt-neg">Marks for Incorrect (e.g. -1 or 0)</label>
                <input
                  id="mt-neg"
                  type="number"
                  step="0.5"
                  required
                  className="pt-input"
                  value={incorrectMarks}
                  onChange={(e) => setIncorrectMarks(e.target.value)}
                />
              </div>

              <div className="pt-field">
                <label htmlFor="mt-unatt">Marks for Unattempted</label>
                <input
                  id="mt-unatt"
                  type="number"
                  step="0.5"
                  required
                  className="pt-input"
                  value={unattemptedMarks}
                  onChange={(e) => setUnattemptedMarks(e.target.value)}
                />
              </div>
            </div>

            <div className="item-list">
              {questions.map((q, idx) => (
                <div
                  key={q.id}
                  className="item-row"
                  style={{ flexDirection: 'column', gap: 10 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      width: '100%',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <strong>Question #{idx + 1}</strong>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        className="icon-action-btn is-danger"
                        onClick={() =>
                          setQuestions((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label={`Remove Question ${idx + 1}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  <div className="form-grid" style={{ width: '100%' }}>
                    <div className="pt-field">
                      <label>Subject</label>
                      <select
                        className="pt-select"
                        value={q.subject}
                        onChange={(e) =>
                          updateQuestionField(idx, 'subject', e.target.value)
                        }
                      >
                        <option value="Physics">Physics</option>
                        <option value="Chemistry">Chemistry</option>
                        <option value="Mathematics">Mathematics</option>
                        <option value="Biology">Biology</option>
                      </select>
                    </div>
                    <div className="pt-field">
                      <label>Topic / Chapter</label>
                      <input
                        type="text"
                        className="pt-input"
                        value={q.topic}
                        onChange={(e) =>
                          updateQuestionField(idx, 'topic', e.target.value)
                        }
                        placeholder="e.g., Kinematics"
                      />
                    </div>
                    <div className="pt-field form-grid-full">
                      <label>Question Prompt</label>
                      <textarea
                        required
                        className="pt-textarea"
                        value={q.prompt}
                        onChange={(e) =>
                          updateQuestionField(idx, 'prompt', e.target.value)
                        }
                      />
                    </div>
                    <div className="pt-field">
                      <label>Option A</label>
                      <input
                        type="text"
                        required
                        className="pt-input"
                        value={q.optA}
                        onChange={(e) =>
                          updateQuestionField(idx, 'optA', e.target.value)
                        }
                      />
                    </div>
                    <div className="pt-field">
                      <label>Option B</label>
                      <input
                        type="text"
                        required
                        className="pt-input"
                        value={q.optB}
                        onChange={(e) =>
                          updateQuestionField(idx, 'optB', e.target.value)
                        }
                      />
                    </div>
                    <div className="pt-field">
                      <label>Option C</label>
                      <input
                        type="text"
                        required
                        className="pt-input"
                        value={q.optC}
                        onChange={(e) =>
                          updateQuestionField(idx, 'optC', e.target.value)
                        }
                      />
                    </div>
                    <div className="pt-field">
                      <label>Option D</label>
                      <input
                        type="text"
                        required
                        className="pt-input"
                        value={q.optD}
                        onChange={(e) =>
                          updateQuestionField(idx, 'optD', e.target.value)
                        }
                      />
                    </div>
                    <div className="pt-field">
                      <label>Correct Option</label>
                      <select
                        className="pt-select"
                        value={q.correctKey}
                        onChange={(e) =>
                          updateQuestionField(idx, 'correctKey', e.target.value)
                        }
                      >
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                      </select>
                    </div>
                    <div className="pt-field">
                      <label>Explanation (optional)</label>
                      <input
                        type="text"
                        className="pt-input"
                        value={q.explanation}
                        onChange={(e) =>
                          updateQuestionField(
                            idx,
                            'explanation',
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() =>
                  setQuestions((prev) => [...prev, emptyQuestion()])
                }
              >
                <Plus size={15} />
                <span>Add Question</span>
              </button>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Save Mock Test
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setMode('list')}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {mode === 'runner' && runningTest && (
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
            <div>
              <h3 className="panel-title">{runningTest.title}</h3>
              <p className="panel-subtitle">
                Marking: +{runningTest.markingScheme?.correct ?? 4} /{' '}
                {runningTest.markingScheme?.incorrect ?? -1} /{' '}
                {runningTest.markingScheme?.unattempted ?? 0}
              </p>
            </div>
            <div className="tag-chip is-warning" style={{ fontSize: '1rem', padding: '8px 14px' }}>
              <Clock size={16} />
              <span>
                {mm}:{ss}
              </span>
            </div>
          </div>

          <div className="item-list">
            {runningTest.questions.map((q, idx) => (
              <div
                key={q.id}
                className="item-row"
                style={{ flexDirection: 'column', gap: 10 }}
              >
                <div className="item-row-meta">
                  <span className="tag-chip">{q.subject}</span>
                  <span>{q.topic}</span>
                </div>
                <span className="item-row-title">
                  Q{idx + 1}. {q.prompt}
                </span>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 8,
                    width: '100%',
                  }}
                >
                  {q.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: prev[q.id] === opt ? '' : opt,
                        }))
                      }
                      className={`role-option ${
                        answers[q.id] === opt ? 'is-selected' : ''
                      }`}
                      style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={handleSubmitTest}
            >
              Submit Mock Test
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setMode('list')}
            >
              Exit Without Submitting
            </button>
          </div>
        </section>
      )}

      {mode === 'result' && activeAttemptResult && (
        <section className="card panel-card">
          <h3 className="panel-title">
            Result: {activeAttemptResult.testTitle}
          </h3>
          <div className="tab-row">
            <span className="tag-chip is-success">
              Score: {activeAttemptResult.score} / {activeAttemptResult.maxMarks}
            </span>
            <span className="tag-chip">
              Correct: {activeAttemptResult.correctCount}
            </span>
            <span className="tag-chip is-danger">
              Incorrect: {activeAttemptResult.incorrectCount}
            </span>
            <span className="tag-chip">
              Unattempted: {activeAttemptResult.unattemptedCount}
            </span>
            <span className="tag-chip">
              Accuracy: {activeAttemptResult.accuracy}%
            </span>
          </div>

          {activeAttemptResult.questions?.length > 0 && (
            <div className="item-list">
              {activeAttemptResult.questions.map((q, idx) => {
                const chosen = activeAttemptResult.answers?.[q.id] || '';
                const isCorrect = chosen === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="item-row"
                    style={{ flexDirection: 'column', gap: 8 }}
                  >
                    <span className="item-row-title">
                      Q{idx + 1}. {q.prompt}
                    </span>
                    <div
                      className={`status-banner ${
                        !chosen
                          ? ''
                          : isCorrect
                            ? ''
                            : 'is-error'
                      }`}
                      style={{ width: '100%' }}
                    >
                      {!chosen
                        ? `Unattempted • Correct Answer: ${q.correctAnswer}`
                        : isCorrect
                          ? `Correct (${chosen})`
                          : `Incorrect (Your answer: ${chosen} • Correct: ${q.correctAnswer})`}
                      {q.explanation ? ` — ${q.explanation}` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {mode === 'list' && (
        <>
          <section className="card panel-card">
            <h3 className="panel-title">
              Your Mock Tests ({mockTests.length})
            </h3>
            {mockTests.length === 0 ? (
              <div className="empty-state">
                <p style={{ marginBottom: 12 }}>
                  No mock tests created yet. Create a custom timed mock test to
                  start practicing.
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={openNewBuilder}
                >
                  Create Your First Mock Test
                </button>
              </div>
            ) : (
              <div className="item-list">
                {mockTests.map((test) => (
                  <div key={test.id} className="item-row">
                    <div className="item-row-main">
                      <span className="item-row-title">{test.title}</span>
                      <div className="item-row-meta">
                        <span className="tag-chip">{test.exam}</span>
                        <span>{test.questions?.length || 0} questions</span>
                        <span>{test.durationMinutes || 60} min</span>
                        <span>
                          Scheme: +{test.markingScheme?.correct ?? 4} /{' '}
                          {test.markingScheme?.incorrect ?? -1}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary"
                        style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                        onClick={() => startTest(test)}
                      >
                        <Play size={14} />
                        <span>Start Test</span>
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn"
                        onClick={() => openEditBuilder(test)}
                        aria-label={`Edit ${test.title}`}
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action-btn is-danger"
                        onClick={() => setConfirmDelete(test)}
                        aria-label={`Delete ${test.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="module-grid-2">
            <section className="card panel-card">
              <h3 className="panel-title">
                Previous Attempts ({mockAttempts.length})
              </h3>
              {mockAttempts.length === 0 ? (
                <div className="empty-state">
                  No mock test attempts submitted yet.
                </div>
              ) : (
                <div className="item-list">
                  {mockAttempts.map((att) => (
                    <div key={att.id} className="item-row">
                      <div className="item-row-main">
                        <span className="item-row-title">{att.testTitle}</span>
                        <div className="item-row-meta">
                          <span className="tag-chip is-success">
                            {att.score}/{att.maxMarks} ({att.accuracy}% acc)
                          </span>
                          <span>
                            {att.correctCount}✓ {att.incorrectCount}✗{' '}
                            {att.unattemptedCount} skipped
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={() => viewPastAttempt(att)}
                      >
                        Review
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="card panel-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={18} style={{ color: '#fcd34d' }} />
                <h3 className="panel-title">Detected Weak Topics</h3>
              </div>
              {weakTopics.length === 0 ? (
                <div className="empty-state">
                  Weak topics appear automatically from mock test mistakes and
                  unresolved error logs.
                </div>
              ) : (
                <div className="item-list">
                  {weakTopics.map((weak) => (
                    <div key={weak.key} className="item-row">
                      <div className="item-row-main">
                        <span className="item-row-title">{weak.topic}</span>
                        <div className="item-row-meta">
                          <span className="tag-chip is-warning">
                            {weak.subject}
                          </span>
                          <span>{weak.reasons.join(' • ')}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                        onClick={() => handleQueueWeakTopic(weak)}
                      >
                        + Plan
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete Mock Test"
        message={`Delete "${confirmDelete?.title}"? Saved attempts remain in history.`}
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setBusy(true);
          try {
            await deleteMockTest(user.uid, confirmDelete.id);
            setConfirmDelete(null);
            setStatusMsg('Deleted mock test.');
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
