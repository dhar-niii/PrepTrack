import { useState } from 'react';
import {
  Bell,
  Copy,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useExam } from '../../hooks/useExam';
import { useStudentData } from '../../hooks/useStudentData';
import {
  generateParentInviteCode,
  redeemParentInviteCode,
  revokeParentLink,
  updateParentSharingSettings,
} from '../../services/studentDataService';
import { updateUserPreferences } from '../../services/userService';
import { FIREBASE_STATUS } from '../../config/firebase';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import '../../styles/modules.css';

const SHARING_OPTIONS = [
  { key: 'shareSyllabusProgress', label: 'Syllabus completion & subject progress' },
  { key: 'shareMockScores', label: 'Mock test scores & averages' },
  { key: 'shareStudyHours', label: 'Weekly study hours & session logs' },
  { key: 'shareTasksAndRevisions', label: 'Study planner tasks & revision queue' },
  { key: 'shareErrorLogs', label: 'Error log / mistake notebook summary' },
];

export default function SettingsPage() {
  const { user, profile, role, instituteId, refreshClaims, signOutUser } =
    useAuth();
  const { selectedExam, setSelectedExam } = useExam();
  const { sharingSettings, parentLinks, parentInvites, dataError } =
    useStudentData();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [dailyGoalHours, setDailyGoalHours] = useState(
    String(profile?.dailyGoalHours || 6)
  );
  const [parentCodeInput, setParentCodeInput] = useState('');
  const [latestInvite, setLatestInvite] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(null);

  async function handleSavePreferences(event) {
    event.preventDefault();
    if (!user?.uid) return;
    if (!displayName.trim()) {
      setErrorMsg('Display name cannot be empty.');
      return;
    }

    setBusy(true);
    setStatusMsg('');
    setErrorMsg('');
    try {
      await updateUserPreferences(user.uid, {
        displayName: displayName.trim(),
        dailyGoalHours: Number(dailyGoalHours || 6),
      });
      setStatusMsg('Profile and study preferences saved to Firestore.');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleSharing(key) {
    if (!user?.uid) return;
    setErrorMsg('');
    try {
      await updateParentSharingSettings(user.uid, {
        [key]: !sharingSettings[key],
      });
      setStatusMsg('Updated parent sharing permissions.');
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleGenerateInvite() {
    if (!user?.uid) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const invite = await generateParentInviteCode(
        user.uid,
        profile?.displayName || user.email
      );
      setLatestInvite(invite);
      setStatusMsg(`Generated single-use invite code: ${invite.code}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRedeemAsParent(event) {
    event.preventDefault();
    if (!parentCodeInput.trim()) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await redeemParentInviteCode(parentCodeInput.trim(), {
        uid: user.uid,
        email: user.email,
        displayName: profile?.displayName || user.displayName,
      });
      setParentCodeInput('');
      setStatusMsg(`Successfully linked to student: ${res.studentName}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleBrowserReminders() {
    if (!('Notification' in window)) {
      setErrorMsg('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    setStatusMsg(`Browser notification permission: ${perm}`);
  }

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Profile, Settings &amp; Sharing Permissions</h2>
          <p>
            Manage your authenticated Firebase session ({FIREBASE_STATUS.modeLabel}
            ), profile details, exam preferences, and parent sharing controls.
          </p>
        </div>

        <button type="button" className="btn btn-secondary" onClick={signOutUser}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </section>

      {(errorMsg || dataError) && (
        <div className="status-banner is-error">{errorMsg || dataError}</div>
      )}
      {statusMsg && <div className="status-banner">{statusMsg}</div>}

      <div className="module-grid-2">
        <section className="card panel-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} style={{ color: 'var(--accent-primary)' }} />
            <h3 className="panel-title">Profile &amp; Role Verification</h3>
          </div>

          <div className="item-list">
            <div className="item-row">
              <div className="item-row-main">
                <span className="item-row-title">
                  {profile?.displayName || user?.email}
                </span>
                <div className="item-row-meta">
                  <span>{user?.email}</span>
                  <span className="tag-chip">{role}</span>
                  {instituteId && (
                    <span className="tag-chip">Institute: {instituteId}</span>
                  )}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                onClick={async () => {
                  await refreshClaims();
                  setStatusMsg('Refreshed Firebase Auth role claims.');
                }}
              >
                <RefreshCw size={14} />
                <span>Refresh Claims</span>
              </button>
            </div>
          </div>

          <form className="form-grid" onSubmit={handleSavePreferences}>
            <div className="pt-field form-grid-full">
              <label htmlFor="settings-name">Full Name</label>
              <input
                id="settings-name"
                type="text"
                required
                className="pt-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="pt-field">
              <label htmlFor="settings-exam">Target Exam</label>
              <select
                id="settings-exam"
                className="pt-select"
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
              >
                <option value="JEE">JEE (Main &amp; Advanced)</option>
                <option value="NEET">NEET UG</option>
              </select>
            </div>

            <div className="pt-field">
              <label htmlFor="settings-goal">Daily Study Goal (hrs)</label>
              <input
                id="settings-goal"
                type="number"
                min="1"
                max="16"
                className="pt-input"
                value={dailyGoalHours}
                onChange={(e) => setDailyGoalHours(e.target.value)}
              />
            </div>

            <div
              className="form-grid-full"
              style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
            >
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Save Profile &amp; Preferences
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleBrowserReminders}
              >
                <Bell size={15} />
                <span>Enable Browser Reminders</span>
              </button>
            </div>
          </form>
        </section>

        {role === 'parent' ? (
          <section className="card panel-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={18} style={{ color: 'var(--accent-primary)' }} />
              <h3 className="panel-title">Redeem Student Invitation</h3>
            </div>
            <p className="panel-subtitle">
              Enter the single-use code generated by your student to view the
              categories they choose to share.
            </p>
            <form className="form-grid" onSubmit={handleRedeemAsParent}>
              <div className="pt-field form-grid-full">
                <label htmlFor="settings-invite">Invitation Code</label>
                <input
                  id="settings-invite"
                  type="text"
                  required
                  className="pt-input"
                  value={parentCodeInput}
                  onChange={(e) => setParentCodeInput(e.target.value.toUpperCase())}
                  placeholder="PT-XXXXXX"
                />
              </div>
              <div className="form-grid-full">
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Redeem Code
                </button>
              </div>
            </form>
          </section>
        ) : (
          role === 'student' && (
            <section className="card panel-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={18} style={{ color: 'var(--accent-primary)' }} />
                <h3 className="panel-title">Parent Invitations &amp; Privacy</h3>
              </div>
              <p className="panel-subtitle">
                Generate a 48-hour single-use code for a parent, and control
                exactly what they are permitted to view.
              </p>

              <div
                style={{
                  display: 'flex',
                  gap: 10,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={handleGenerateInvite}
                >
                  Generate Parent Invite Code
                </button>

                {latestInvite && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      navigator.clipboard?.writeText(latestInvite.code);
                      setStatusMsg(`Copied ${latestInvite.code} to clipboard.`);
                    }}
                  >
                    <Copy size={14} />
                    <span>{latestInvite.code}</span>
                  </button>
                )}
              </div>

              <div className="item-list">
                {SHARING_OPTIONS.map((opt) => (
                  <label
                    key={opt.key}
                    className="item-row"
                    style={{ cursor: 'pointer', alignItems: 'center' }}
                  >
                    <span style={{ fontSize: '0.88rem' }}>{opt.label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(sharingSettings[opt.key])}
                      onChange={() => handleToggleSharing(opt.key)}
                    />
                  </label>
                ))}
              </div>
            </section>
          )
        )}
      </div>

      {role === 'student' && (
        <section className="card panel-card">
          <h3 className="panel-title">
            Linked Parents ({parentLinks.length}) &amp; Active Invites (
            {parentInvites.filter((i) => !i.used).length})
          </h3>
          {parentLinks.length === 0 ? (
            <div className="empty-state">No parents linked to your account.</div>
          ) : (
            <div className="item-list">
              {parentLinks.map((link) => (
                <div key={link.id} className="item-row">
                  <div className="item-row-main">
                    <span className="item-row-title">
                      {link.parentName || 'Parent'}
                    </span>
                    <span className="item-row-meta">{link.parentEmail}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 12px', fontSize: '0.8rem' }}
                    onClick={() => setConfirmRevoke(link)}
                  >
                    <Trash2 size={14} />
                    <span>Revoke Access</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(confirmRevoke)}
        title="Revoke Parent Access"
        message={`Remove viewing access for "${confirmRevoke?.parentName || confirmRevoke?.parentEmail}"?`}
        confirmLabel="Revoke"
        busy={busy}
        onCancel={() => setConfirmRevoke(null)}
        onConfirm={async () => {
          if (!confirmRevoke) return;
          setBusy(true);
          try {
            await revokeParentLink(confirmRevoke.id);
            setConfirmRevoke(null);
            setStatusMsg('Revoked parent access.');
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
