import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock3 } from 'lucide-react';
import './UpcomingTasks.css';

const FILTERS = ['All', 'Pending', 'Completed'];

/**
 * Displays real Firestore tasks from the student's Study Planner.
 */
export default function UpcomingTasks({ tasks, onToggleTask }) {
  const [filter, setFilter] = useState('All');

  const filteredTasks = tasks.filter((task) => {
    if (filter === 'Pending') return !task.completed;
    if (filter === 'Completed') return task.completed;
    return true;
  });

  return (
    <section className="dashboard-section" aria-labelledby="tasks-heading">
      <div className="section-header">
        <div>
          <h3 id="tasks-heading" className="section-title">
            Upcoming Tasks
          </h3>
          <p className="section-subtitle">
            Synced directly with your Study Planner in Firestore.
          </p>
        </div>

        <div className="tasks-header-controls">
          <div className="task-filter-group" role="group" aria-label="Filter tasks">
            {FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                className={`filter-pill ${filter === option ? 'is-active' : ''}`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="tasks-card card">
        {filteredTasks.length === 0 ? (
          <div className="tasks-empty">
            <p style={{ marginBottom: 12 }}>
              {tasks.length === 0
                ? 'No study tasks scheduled yet. Add tasks or generate a personalized plan in Study Planner.'
                : `No ${filter.toLowerCase()} tasks in your planner.`}
            </p>
            <Link to="/planner" className="btn btn-secondary">
              Go to Study Planner
            </Link>
          </div>
        ) : (
          <ul className="tasks-list">
            {filteredTasks.slice(0, 6).map((task) => (
              <li
                key={task.id}
                className={`task-row ${task.completed ? 'is-completed' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id, !task.completed)}
                  className="task-checkbox"
                  aria-label={`Mark "${task.title}" as ${
                    task.completed ? 'pending' : 'completed'
                  }`}
                  aria-pressed={task.completed}
                >
                  {task.completed && <Check size={14} strokeWidth={3} />}
                </button>

                <div className="task-main">
                  <span className="task-title">{task.title}</span>
                  <div className="task-meta">
                    <span className="task-subject-tag">{task.subject}</span>
                    {task.dueDate && (
                      <span className="task-due">
                        <Clock3 size={13} aria-hidden="true" />
                        <span>
                          Due {task.dueDate}
                          {task.dueTime ? ` at ${task.dueTime}` : ''}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <span
                  className={`priority-pill priority-${String(
                    task.priority || 'Medium'
                  ).toLowerCase()}`}
                >
                  {task.priority || 'Medium'}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="tasks-footer">
          <span className="tasks-footer-note">
            Changes sync immediately to Cloud Firestore.
          </span>
          <Link to="/planner" className="tasks-planner-link">
            <span>Manage all in Study Planner</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
