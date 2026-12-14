import { useEffect, useState } from 'react';
import { Megaphone, Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchBatchAnnouncements,
  fetchPermittedStudentSnapshot,
  fetchTeacherBatches,
  postBatchAnnouncement,
} from '../../services/instituteService';
import {
  calculateMockAverage,
  calculateSubjectProgress,
  calculateWeeklyStudyHours,
} from '../../utils/metrics';
import { detectWeakTopics } from '../../utils/studyIntelligence';
import '../../styles/modules.css';

/**
 * Institute Teacher dashboard strictly scoped to the teacher's verified
 * `instituteId` and assigned batches (`teacherUids`).
 */
export default function TeacherWorkspace() {
  const { user, profile, instituteId } = useAuth();
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [studentSnapshots, setStudentSnapshots] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    async function loadBatches() {
      if (!instituteId || !user?.uid) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setErrorMsg('');
      try {
        const list = await fetchTeacherBatches(instituteId, user.uid);
        if (!active) return;
        setBatches(list);
        if (list.length > 0) {
          setSelectedBatchId((prev) => prev || list[0].id);
        }
      } catch (err) {
        if (active) setErrorMsg(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBatches();
    return () => {
      active = false;
    };
  }, [instituteId, user?.uid]);

  useEffect(() => {
    let active = true;
    async function loadBatchDetails() {
      const batch = batches.find((b) => b.id === selectedBatchId);
      if (!batch || !instituteId) {
        setStudentSnapshots([]);
        setAnnouncements([]);
        return;
      }

      try {
        const [annList, snapshots] = await Promise.all([
          fetchBatchAnnouncements(instituteId, batch.id),
          Promise.all(
            (batch.studentUids || []).map((uid) =>
              fetchPermittedStudentSnapshot(uid, 'teacher').catch(() => null)
            )
          ),
        ]);
        if (!active) return;
        setAnnouncements(annList);
        setStudentSnapshots(snapshots.filter(Boolean));
      } catch (err) {
        if (active) setErrorMsg(err.message);
      }
    }
    loadBatchDetails();
    return () => {
      active = false;
    };
  }, [batches, selectedBatchId, instituteId]);

  async function handlePostAnnouncement(event) {
    event.preventDefault();
    if (!instituteId || !selectedBatchId || !title.trim() || !message.trim()) {
      setErrorMsg('Guidance title and instructions are required.');
      return;
    }
    setPosting(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      await postBatchAnnouncement(instituteId, selectedBatchId, {
        title,
        message,
        authorUid: user.uid,
        authorName: profile?.displayName || user.email,
      });
      setTitle('');
      setMessage('');
      const updated = await fetchBatchAnnouncements(instituteId, selectedBatchId);
      setAnnouncements(updated);
      setStatusMsg('Posted study guidance to batch.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to post announcement.');
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Institute Teacher Workspace</h2>
          <p>
            Scoped to your assigned institute (<code>{instituteId || 'Unassigned'}</code>)
            and batches. Cross-institute or unassigned student records cannot be
            accessed.
          </p>
        </div>
      </section>

      {statusMsg && <div className="status-banner">{statusMsg}</div>}
      {errorMsg && <div className="status-banner is-error">{errorMsg}</div>}

      {loading ? (
        <div className="card panel-card">Loading assigned batches...</div>
      ) : batches.length === 0 ? (
        <div className="card panel-card">
          <div className="empty-state">
            No batches are assigned to your teacher account yet. Ask your
            Platform Admin to assign you to a batch in your institute.
          </div>
        </div>
      ) : (
        <>
          <div className="tab-row">
            {batches.map((batch) => (
              <button
                key={batch.id}
                type="button"
                className={`tab-btn ${
                  selectedBatchId === batch.id ? 'is-active' : ''
                }`}
                onClick={() => setSelectedBatchId(batch.id)}
              >
                {batch.name} ({batch.examType})
              </button>
            ))}
          </div>

          <section className="card panel-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} style={{ color: 'var(--accent-primary)' }} />
              <h3 className="panel-title">
                Assigned Students ({studentSnapshots.length})
              </h3>
            </div>

            {studentSnapshots.length === 0 ? (
              <div className="empty-state">
                No students assigned to this batch yet.
              </div>
            ) : (
              <div className="item-list">
                {studentSnapshots.map((snap) => {
                  const exam = snap.student.selectedExam || 'JEE';
                  const subs = calculateSubjectProgress(
                    exam,
                    snap.syllabusProgress
                  );
                  const avgSyllabus =
                    subs.length > 0
                      ? Math.round(
                          subs.reduce((s, item) => s + item.progress, 0) /
                            subs.length
                        )
                      : 0;
                  const hrs = calculateWeeklyStudyHours(snap.studySessions);
                  const mockAvg = calculateMockAverage(snap.mockTests, exam);
                  const weak = detectWeakTopics({
                    examType: exam,
                    mockTests: snap.mockTests,
                    errorLogs: snap.errorLogs,
                    syllabusProgressMap: snap.syllabusProgress,
                  });

                  return (
                    <div key={snap.student.uid} className="item-row">
                      <div className="item-row-main">
                        <span className="item-row-title">
                          {snap.student.displayName || snap.student.email} ({exam})
                        </span>
                        <div className="item-row-meta">
                          <span className="tag-chip">Syllabus: {avgSyllabus}%</span>
                          <span className="tag-chip">7d Study: {hrs} hrs</span>
                          <span className="tag-chip is-success">
                            Mock Avg:{' '}
                            {mockAvg.count > 0
                              ? `${mockAvg.avgScore}/${mockAvg.avgMaxMarks}`
                              : 'None'}
                          </span>
                          {weak.length > 0 && (
                            <span className="tag-chip is-warning">
                              Weak: {weak.slice(0, 2).map((w) => w.topic).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card panel-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Megaphone size={18} style={{ color: 'var(--accent-primary)' }} />
              <h3 className="panel-title">Batch Study Guidance</h3>
            </div>

            <form className="form-grid" onSubmit={handlePostAnnouncement}>
              <div className="pt-field form-grid-full">
                <label htmlFor="ann-title">Guidance Title</label>
                <input
                  id="ann-title"
                  type="text"
                  required
                  className="pt-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekend Rotational Motion Practice Sheet"
                />
              </div>
              <div className="pt-field form-grid-full">
                <label htmlFor="ann-msg">Instructions</label>
                <textarea
                  id="ann-msg"
                  required
                  className="pt-textarea"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <div className="form-grid-full">
                <button type="submit" className="btn btn-primary" disabled={posting}>
                  {posting ? 'Posting...' : 'Post to Batch'}
                </button>
              </div>
            </form>

            {announcements.length > 0 && (
              <div className="item-list">
                {announcements.map((ann) => (
                  <div key={ann.id} className="item-row">
                    <div className="item-row-main">
                      <span className="item-row-title">{ann.title}</span>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                        {ann.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
