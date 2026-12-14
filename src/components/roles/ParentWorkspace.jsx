import { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchParentLinksForParent,
  fetchPermittedStudentSnapshot,
} from '../../services/instituteService';
import { redeemParentInviteCode } from '../../services/studentDataService';
import {
  calculateMockAverage,
  calculateSubjectProgress,
  calculateWeeklyStudyHours,
} from '../../utils/metrics';
import '../../styles/modules.css';

/**
 * Parent workspace showing linked students and ONLY the data categories
 * permitted by each student's `sharingSettings/parents` flags.
 */
export default function ParentWorkspace() {
  const { user, profile } = useAuth();
  const [links, setLinks] = useState([]);
  const [selectedStudentUid, setSelectedStudentUid] = useState('');
  const [snapshot, setSnapshot] = useState(null);
  const [inviteCode, setInviteCode] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  async function refreshLinks() {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const list = await fetchParentLinksForParent(user.uid);
      setLinks(list);
      if (list.length > 0) {
        setSelectedStudentUid((prev) => prev || list[0].studentUid);
      } else {
        setSelectedStudentUid('');
        setSnapshot(null);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.uid) return;
      try {
        const list = await fetchParentLinksForParent(user.uid);
        if (!active) return;
        setLinks(list);
        if (list.length > 0) {
          setSelectedStudentUid((prev) => prev || list[0].studentUid);
        }
      } catch (err) {
        if (active) setErrorMsg(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  useEffect(() => {
    let active = true;
    async function loadStudent() {
      if (!selectedStudentUid) {
        setSnapshot(null);
        return;
      }
      try {
        const data = await fetchPermittedStudentSnapshot(
          selectedStudentUid,
          'parent'
        );
        if (active) setSnapshot(data);
      } catch (err) {
        if (active) setErrorMsg(err.message);
      }
    }
    loadStudent();
    return () => {
      active = false;
    };
  }, [selectedStudentUid]);

  async function handleRedeem(event) {
    event.preventDefault();
    if (!inviteCode.trim()) return;
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await redeemParentInviteCode(inviteCode.trim(), {
        uid: user.uid,
        email: user.email,
        displayName: profile?.displayName || user.displayName,
      });
      setStatusMsg(`Linked to student: ${res.studentName}`);
      setInviteCode('');
      await refreshLinks();
      setSelectedStudentUid(res.studentUid);
    } catch (err) {
      setErrorMsg(err.message || 'Could not redeem invite code.');
    }
  }

  const exam = snapshot?.student?.selectedExam || 'JEE';
  const perms = snapshot?.permissions || {};
  const subjectProgress =
    snapshot && perms.shareSyllabusProgress
      ? calculateSubjectProgress(exam, snapshot.syllabusProgress)
      : [];
  const weeklyHours =
    snapshot && perms.shareStudyHours
      ? calculateWeeklyStudyHours(snapshot.studySessions)
      : null;
  const mockAvg =
    snapshot && perms.shareMockScores
      ? calculateMockAverage(snapshot.mockTests, exam)
      : null;

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Parent Progress Portal</h2>
          <p>
            Access is granted strictly via student-generated invitation codes.
            Each student controls which categories are shared with you.
          </p>
        </div>
      </section>

      {statusMsg && <div className="status-banner">{statusMsg}</div>}
      {errorMsg && <div className="status-banner is-error">{errorMsg}</div>}

      <section className="card panel-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <KeyRound size={18} style={{ color: 'var(--accent-primary)' }} />
          <h3 className="panel-title">Redeem Student Invite Code</h3>
        </div>
        <form className="form-grid" onSubmit={handleRedeem}>
          <div className="pt-field">
            <label htmlFor="parent-invite-code">Invite Code</label>
            <input
              id="parent-invite-code"
              type="text"
              required
              className="pt-input"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="e.g., PT-7X9K2M"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              Link Student Account
            </button>
          </div>
        </form>
      </section>

      {loading ? (
        <div className="card panel-card">Loading linked students...</div>
      ) : links.length === 0 ? (
        <div className="card panel-card">
          <div className="empty-state">
            No student accounts linked yet. Ask your student to generate an
            invite code from their Settings &amp; Sync page.
          </div>
        </div>
      ) : (
        <>
          <div className="tab-row">
            {links.map((link) => (
              <button
                key={link.id}
                type="button"
                className={`tab-btn ${
                  selectedStudentUid === link.studentUid ? 'is-active' : ''
                }`}
                onClick={() => setSelectedStudentUid(link.studentUid)}
              >
                {link.studentName}
              </button>
            ))}
          </div>

          {snapshot && (
            <div className="module-stack">
              <section className="card panel-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} style={{ color: 'var(--accent-primary)' }} />
                  <h3 className="panel-title">
                    {snapshot.student.displayName} — {exam} Track
                  </h3>
                </div>

                <div className="module-grid-2">
                  <div className="item-row">
                    <div className="item-row-main">
                      <span className="item-row-title">Weekly Study Hours</span>
                      {perms.shareStudyHours ? (
                        <span className="tag-chip is-success">
                          {weeklyHours} hrs (last 7 days)
                        </span>
                      ) : (
                        <span className="item-row-meta">
                          <Lock size={13} /> Hidden by student privacy settings
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="item-row">
                    <div className="item-row-main">
                      <span className="item-row-title">Mock Test Average</span>
                      {perms.shareMockScores ? (
                        <span className="tag-chip is-success">
                          {mockAvg.count > 0
                            ? `${mockAvg.avgScore}/${mockAvg.avgMaxMarks} (${mockAvg.avgPercent}%)`
                            : 'No mock tests logged yet'}
                        </span>
                      ) : (
                        <span className="item-row-meta">
                          <Lock size={13} /> Hidden by student privacy settings
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              <section className="card panel-card">
                <h3 className="panel-title">Syllabus Progress</h3>
                {!perms.shareSyllabusProgress ? (
                  <div className="empty-state">
                    <Lock size={15} style={{ marginRight: 6 }} />
                    Student has disabled sharing syllabus progress.
                  </div>
                ) : (
                  <div className="module-grid-3">
                    {subjectProgress.map((sub) => (
                      <div key={sub.id} className="item-row" style={{ flexDirection: 'column' }}>
                        <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between' }}>
                          <strong>{sub.name}</strong>
                          <span>{sub.progress}%</span>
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
                <h3 className="panel-title">Tasks &amp; Error Log</h3>
                <div className="module-grid-2">
                  <div>
                    <p className="pt-label" style={{ marginBottom: 8 }}>
                      Study Tasks &amp; Revisions
                    </p>
                    {!perms.shareTasksAndRevisions ? (
                      <div className="empty-state">
                        Hidden by student privacy settings.
                      </div>
                    ) : (
                      <p className="panel-subtitle">
                        {snapshot.tasks.filter((t) => !t.completed).length} open
                        tasks • {snapshot.revisions.length} revision entries
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="pt-label" style={{ marginBottom: 8 }}>
                      Error Log Summary
                    </p>
                    {!perms.shareErrorLogs ? (
                      <div className="empty-state">
                        Hidden by student privacy settings.
                      </div>
                    ) : (
                      <p className="panel-subtitle">
                        {snapshot.errorLogs.filter((e) => !e.resolved).length}{' '}
                        unresolved mistakes logged
                      </p>
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
