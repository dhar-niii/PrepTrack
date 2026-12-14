import { useEffect, useState } from 'react';
import { Building2, Shield, UserPlus, Users } from 'lucide-react';
import {
  callCreateInstitute,
  callProvisionTeacher,
  callUpsertBatch,
  fetchAllInstitutes,
  fetchInstituteDetails,
} from '../../services/instituteService';
import '../../styles/modules.css';

/**
 * Platform Admin console for provisioning Institutes, Teachers (via Firebase
 * Auth Custom Claims), and Batches with scoped student assignments.
 */
export default function AdminWorkspace() {
  const [institutes, setInstitutes] = useState([]);
  const [selectedInstituteId, setSelectedInstituteId] = useState('');
  const [details, setDetails] = useState({ teachers: [], batches: [] });

  const [instName, setInstName] = useState('');
  const [instCity, setInstCity] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [batchName, setBatchName] = useState('');
  const [batchExam, setBatchExam] = useState('JEE');
  const [batchTeacherUids, setBatchTeacherUids] = useState([]);
  const [batchStudentEmails, setBatchStudentEmails] = useState('');

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadInstitutes() {
    const list = await fetchAllInstitutes();
    setInstitutes(list);
    if (list.length > 0) {
      setSelectedInstituteId((prev) => prev || list[0].id);
    }
  }

  useEffect(() => {
    let active = true;
    fetchAllInstitutes().then((list) => {
      if (!active) return;
      setInstitutes(list);
      if (list.length > 0) {
        setSelectedInstituteId((prev) => prev || list[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedInstituteId) return;
    fetchInstituteDetails(selectedInstituteId).then(setDetails);
  }, [selectedInstituteId]);

  async function handleCreateInstitute(event) {
    event.preventDefault();
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await callCreateInstitute({ name: instName, city: instCity });
      setInstName('');
      setInstCity('');
      setStatusMsg(`Created institute "${res.name}" (${res.instituteId}).`);
      await loadInstitutes();
      setSelectedInstituteId(res.instituteId);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to create institute.');
    } finally {
      setBusy(false);
    }
  }

  async function handleProvisionTeacher(event) {
    event.preventDefault();
    if (!selectedInstituteId) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await callProvisionTeacher({
        email: teacherEmail,
        instituteId: selectedInstituteId,
      });
      setTeacherEmail('');
      setStatusMsg(
        `Provisioned ${res.email} as Institute Teacher for ${res.instituteId}.`
      );
      const next = await fetchInstituteDetails(selectedInstituteId);
      setDetails(next);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to provision teacher.');
    } finally {
      setBusy(false);
    }
  }

  function toggleTeacherForBatch(uid) {
    setBatchTeacherUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  }

  async function handleCreateBatch(event) {
    event.preventDefault();
    if (!selectedInstituteId) return;
    setBusy(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      const emails = batchStudentEmails
        .split(',')
        .map((e) => e.trim())
        .filter(Boolean);
      const res = await callUpsertBatch({
        instituteId: selectedInstituteId,
        name: batchName,
        examType: batchExam,
        teacherUids: batchTeacherUids,
        studentEmails: emails,
      });
      setBatchName('');
      setBatchStudentEmails('');
      setBatchTeacherUids([]);
      setStatusMsg(
        `Saved batch (${res.batchId}) with ${res.teacherCount} teacher(s) and ${res.studentCount} student(s).`
      );
      const next = await fetchInstituteDetails(selectedInstituteId);
      setDetails(next);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save batch.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="module-stack">
      <section className="card module-header-card">
        <div className="module-header-copy">
          <h2>Platform Admin Provisioning Console</h2>
          <p>
            Create coaching institutes, assign Teacher custom claims via Cloud
            Functions, and scope student batches securely.
          </p>
        </div>
      </section>

      {statusMsg && <div className="status-banner">{statusMsg}</div>}
      {errorMsg && <div className="status-banner is-error">{errorMsg}</div>}

      <div className="module-grid-2">
        <section className="card panel-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={18} style={{ color: 'var(--accent-primary)' }} />
            <h3 className="panel-title">Create Institute</h3>
          </div>
          <form className="form-grid" onSubmit={handleCreateInstitute}>
            <div className="pt-field form-grid-full">
              <label htmlFor="inst-name">Institute Name</label>
              <input
                id="inst-name"
                type="text"
                required
                className="pt-input"
                value={instName}
                onChange={(e) => setInstName(e.target.value)}
                placeholder="e.g., Apex JEE & NEET Academy"
              />
            </div>
            <div className="pt-field form-grid-full">
              <label htmlFor="inst-city">City</label>
              <input
                id="inst-city"
                type="text"
                className="pt-input"
                value={instCity}
                onChange={(e) => setInstCity(e.target.value)}
                placeholder="e.g., Kota"
              />
            </div>
            <div className="form-grid-full">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Create Institute
              </button>
            </div>
          </form>
        </section>

        <section className="card panel-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserPlus size={18} style={{ color: 'var(--accent-primary)' }} />
            <h3 className="panel-title">Provision Institute Teacher</h3>
          </div>

          <div className="pt-field">
            <label htmlFor="admin-inst-select">Target Institute</label>
            <select
              id="admin-inst-select"
              className="pt-select"
              value={selectedInstituteId}
              onChange={(e) => setSelectedInstituteId(e.target.value)}
            >
              {institutes.length === 0 ? (
                <option value="">Create an institute first</option>
              ) : (
                institutes.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    {inst.name} ({inst.city || 'No city'})
                  </option>
                ))
              )}
            </select>
          </div>

          <form className="form-grid" onSubmit={handleProvisionTeacher}>
            <div className="pt-field form-grid-full">
              <label htmlFor="teacher-email">Existing User Email</label>
              <input
                id="teacher-email"
                type="email"
                required
                className="pt-input"
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
                placeholder="teacher@institute.com"
              />
            </div>
            <div className="form-grid-full">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={busy || !selectedInstituteId}
              >
                Grant Teacher Role
              </button>
            </div>
          </form>
        </section>
      </div>

      {selectedInstituteId && (
        <section className="card panel-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Users size={18} style={{ color: 'var(--accent-primary)' }} />
            <h3 className="panel-title">Assign Batch &amp; Students</h3>
          </div>

          <form className="form-grid" onSubmit={handleCreateBatch}>
            <div className="pt-field">
              <label htmlFor="batch-name">Batch Name</label>
              <input
                id="batch-name"
                type="text"
                required
                className="pt-input"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g., JEE 2027 Morning Batch A"
              />
            </div>

            <div className="pt-field">
              <label htmlFor="batch-exam">Exam Track</label>
              <select
                id="batch-exam"
                className="pt-select"
                value={batchExam}
                onChange={(e) => setBatchExam(e.target.value)}
              >
                <option value="JEE">JEE</option>
                <option value="NEET">NEET</option>
              </select>
            </div>

            <div className="pt-field form-grid-full">
              <span className="pt-label">Select Teachers from Institute</span>
              {details.teachers.length === 0 ? (
                <p className="panel-subtitle">
                  No teachers provisioned in this institute yet.
                </p>
              ) : (
                <div className="tab-row">
                  {details.teachers.map((t) => (
                    <button
                      key={t.uid}
                      type="button"
                      className={`tab-btn ${
                        batchTeacherUids.includes(t.uid) ? 'is-active' : ''
                      }`}
                      onClick={() => toggleTeacherForBatch(t.uid)}
                    >
                      {t.displayName || t.email}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-field form-grid-full">
              <label htmlFor="batch-students">
                Student Emails (comma-separated)
              </label>
              <input
                id="batch-students"
                type="text"
                className="pt-input"
                value={batchStudentEmails}
                onChange={(e) => setBatchStudentEmails(e.target.value)}
                placeholder="student1@example.com, student2@example.com"
              />
            </div>

            <div className="form-grid-full">
              <button type="submit" className="btn btn-primary" disabled={busy}>
                <Shield size={16} />
                <span>Save Batch &amp; Access Rules</span>
              </button>
            </div>
          </form>

          {details.batches.length > 0 && (
            <div className="item-list">
              {details.batches.map((b) => (
                <div key={b.id} className="item-row">
                  <div className="item-row-main">
                    <span className="item-row-title">
                      {b.name} ({b.examType})
                    </span>
                    <div className="item-row-meta">
                      <span className="tag-chip">
                        {(b.teacherUids || []).length} teachers
                      </span>
                      <span className="tag-chip">
                        {(b.studentUids || []).length} students
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
