import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Database, Layers } from 'lucide-react';
import { useExam } from '../../hooks/useExam';
import { PROJECT_MODULES } from '../../data/navigation';
import PreviewBadge from './PreviewBadge';
import './ModulePlaceholder.css';

/**
 * Reusable placeholder view for each of the 10 PrepTrack modules.
 * Displays the module purpose, active exam track, planned features,
 * and future Firestore collection path without any broken controls.
 */
export default function ModulePlaceholder({ module }) {
  const { examMeta } = useExam();
  const Icon = module.icon;

  // Find the next module so the user can step through all 10 modules cleanly.
  const currentIndex = PROJECT_MODULES.findIndex((item) => item.id === module.id);
  const nextModule =
    PROJECT_MODULES[(currentIndex + 1) % PROJECT_MODULES.length];

  return (
    <section className="module-placeholder">
      <div className="module-hero card">
        <div className="module-hero-header">
          <div className="module-icon-wrap">
            <Icon size={26} aria-hidden="true" />
          </div>
          <div className="module-meta">
            <div className="module-badges">
              <span className="module-number-pill">
                Module {module.number} of {PROJECT_MODULES.length}
              </span>
              <PreviewBadge label="Frontend Foundation Placeholder" />
            </div>
            <h2 className="module-title">{module.title}</h2>
            <p className="module-description">{module.description}</p>
          </div>
        </div>

        <div className="module-context-strip">
          <div className="context-chip">
            <Layers size={16} aria-hidden="true" />
            <span>
              Active Track: <strong>{examMeta.name}</strong>
            </span>
          </div>
          <div className="context-chip">
            <Database size={16} aria-hidden="true" />
            <span>
              Planned Firestore Path: <code>{module.firestoreCollection}</code>
            </span>
          </div>
        </div>
      </div>

      <div className="module-details-grid">
        <div className="card module-panel">
          <h3>Planned Capabilities</h3>
          <ul className="module-feature-list">
            {module.plannedFeatures.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>

        <div className="card module-panel">
          <h3>Architecture Readiness</h3>
          <p className="module-panel-text">
            This route and page shell are connected to React Router and read the
            shared <code>ExamContext</code> ({examMeta.shortName}). No fake
            authentication or hardcoded backend state is used here.
          </p>
          <p className="module-panel-text">
            In upcoming tasks, this page will connect to Firebase Authentication
            and Firestore at <code>{module.firestoreCollection}</code>.
          </p>
        </div>
      </div>

      <div className="module-actions">
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>
        <Link to={nextModule.path} className="btn btn-primary">
          <span>Next: {nextModule.title}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
