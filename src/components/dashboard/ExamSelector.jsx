import { Atom, CheckCircle2, Stethoscope } from 'lucide-react';
import { EXAM_OPTIONS } from '../../data/exams';
import { useExam } from '../../hooks/useExam';
import './ExamSelector.css';

const EXAM_CARDS = [
  {
    ...EXAM_OPTIONS.JEE,
    icon: Atom,
    badge: 'Engineering Track',
  },
  {
    ...EXAM_OPTIONS.NEET,
    icon: Stethoscope,
    badge: 'Medical Track',
  },
];

/**
 * Interactive JEE and NEET examination selector cards.
 * Switching tracks immediately updates Subject Progress and preview overview cards.
 */
export default function ExamSelector() {
  const { selectedExam, setSelectedExam } = useExam();

  return (
    <section className="dashboard-section" aria-labelledby="exam-selector-heading">
      <div className="section-header">
        <div>
          <h3 id="exam-selector-heading" className="section-title">
            Examination Track
          </h3>
          <p className="section-subtitle">
            Choose your primary entrance exam to tailor subjects and preview
            metrics.
          </p>
        </div>
      </div>

      <div className="exam-grid">
        {EXAM_CARDS.map((exam) => {
          const Icon = exam.icon;
          const isSelected = selectedExam === exam.id;

          return (
            <button
              key={exam.id}
              type="button"
              onClick={() => setSelectedExam(exam.id)}
              className={`exam-card card ${isSelected ? 'is-active' : ''}`}
              aria-pressed={isSelected}
            >
              <div className="exam-card-top">
                <div className="exam-icon-box">
                  <Icon size={22} aria-hidden="true" />
                </div>

                <div className="exam-card-status">
                  <span className="exam-track-badge">{exam.badge}</span>
                  {isSelected && (
                    <span className="exam-selected-label">
                      <CheckCircle2 size={15} aria-hidden="true" />
                      <span>Selected</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="exam-card-body">
                <h4 className="exam-card-title">{exam.name}</h4>
                <p className="exam-card-subtitle">{exam.subtitle}</p>
              </div>

              <div className="exam-subject-pills">
                {exam.targetSubjects.map((subject) => (
                  <span key={subject} className="subject-chip">
                    {subject}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
