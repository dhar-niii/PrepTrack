import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  CheckSquare,
  Clock,
  TrendingUp,
} from 'lucide-react';
import './OverviewCards.css';

const CARD_ICONS = {
  syllabus: BookOpen,
  'study-hours': Clock,
  'mock-avg': TrendingUp,
  'pending-tasks': CheckSquare,
};

/**
 * Preparation overview cards backed by real Firestore calculations.
 */
export default function OverviewCards({ cards }) {
  return (
    <section className="dashboard-section" aria-labelledby="overview-heading">
      <div className="section-header">
        <div>
          <h3 id="overview-heading" className="section-title">
            Preparation Overview
          </h3>
          <p className="section-subtitle">
            Live summary computed from your saved Firestore records.
          </p>
        </div>
      </div>

      <div className="overview-grid">
        {cards.map((item) => {
          const Icon = CARD_ICONS[item.id] || BookOpen;

          return (
            <Link key={item.id} to={item.route} className="overview-card card">
              <div className="overview-card-top">
                <span className="overview-icon">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <ArrowUpRight
                  size={16}
                  className="overview-arrow"
                  aria-hidden="true"
                />
              </div>

              <div className="overview-card-body">
                <span className="overview-label">{item.label}</span>
                <strong className="overview-value">{item.value}</strong>
                <span className="overview-detail">{item.detail}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
