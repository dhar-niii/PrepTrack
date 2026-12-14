import { Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import SyllabusPage from './pages/modules/SyllabusPage';
import PlannerPage from './pages/modules/PlannerPage';
import MockTestsPage from './pages/modules/MockTestsPage';
import PyqPracticePage from './pages/modules/PyqPracticePage';
import RevisionPage from './pages/modules/RevisionPage';
import ErrorLogPage from './pages/modules/ErrorLogPage';
import NotesPage from './pages/modules/NotesPage';
import FocusTimerPage from './pages/modules/FocusTimerPage';
import AnalyticsPage from './pages/modules/AnalyticsPage';
import SettingsPage from './pages/modules/SettingsPage';

/**
 * Central route configuration for PrepTrack.
 * Unauthenticated users are directed to `/auth` for real Firebase Auth.
 * All 10 existing module routes remain intact inside `AppLayout`.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<DashboardPage />} />

        <Route path="/syllabus" element={<SyllabusPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/mock-tests" element={<MockTestsPage />} />
        <Route path="/pyqs" element={<PyqPracticePage />} />
        <Route path="/revision" element={<RevisionPage />} />
        <Route path="/error-log" element={<ErrorLogPage />} />
        <Route path="/notes" element={<NotesPage />} />
        <Route path="/focus" element={<FocusTimerPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/settings" element={<SettingsPage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
