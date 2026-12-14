import { useAuth } from '../hooks/useAuth';
import { useExam } from '../hooks/useExam';
import { useStudentData } from '../hooks/useStudentData';
import { toggleStudentTask } from '../services/studentDataService';
import {
  calculateMockAverage,
  calculatePreparationMeter,
  calculateSubjectProgress,
  calculateWeeklyStudyHours,
} from '../utils/metrics';
import WelcomeSection from '../components/dashboard/WelcomeSection';
import ExamSelector from '../components/dashboard/ExamSelector';
import OverviewCards from '../components/dashboard/OverviewCards';
import SubjectProgress from '../components/dashboard/SubjectProgress';
import UpcomingTasks from '../components/dashboard/UpcomingTasks';
import TeacherWorkspace from '../components/roles/TeacherWorkspace';
import ParentWorkspace from '../components/roles/ParentWorkspace';
import AdminWorkspace from '../components/roles/AdminWorkspace';
import './DashboardPage.css';

/**
 * Role-aware Dashboard homepage:
 * - Student: Real Preparation Meter, Exam Selector, Overview Cards, Subject Progress, Upcoming Tasks
 * - Teacher: Institute & Assigned Batch Workspace
 * - Parent: Student-permitted Progress Portal
 * - Admin: Institute & Teacher Provisioning Console
 */
export default function DashboardPage() {
  const { user, role } = useAuth();
  const { selectedExam, examMeta } = useExam();
  const {
    syllabusProgress,
    customChapters,
    tasks,
    studySessions,
    mockTests,
    mockAttempts,
    revisions,
    dataError,
  } = useStudentData();

  if (role === 'teacher') return <TeacherWorkspace />;
  if (role === 'parent') return <ParentWorkspace />;
  if (role === 'admin') return <AdminWorkspace />;

  const allMocks = [...mockAttempts, ...mockTests.filter((m) => m.maxMarks > 0)];
  const subjectProgress = calculateSubjectProgress(
    selectedExam,
    syllabusProgress,
    customChapters
  );
  const preparationMeter = calculatePreparationMeter({
    subjectProgress,
    mockTests: allMocks,
    revisions,
    examType: selectedExam,
  });
  const weeklyHours = calculateWeeklyStudyHours(studySessions);
  const mockSummary = calculateMockAverage(allMocks, selectedExam);
  const openTasksCount = tasks.filter((t) => !t.completed).length;

  const totalChapters = subjectProgress.reduce(
    (sum, s) => sum + s.totalChapters,
    0
  );
  const completedChapters = subjectProgress.reduce(
    (sum, s) => sum + s.chaptersCompleted,
    0
  );

  const overviewCards = [
    {
      id: 'syllabus',
      label: 'Syllabus Coverage',
      value: `${preparationMeter.syllabusPercent}%`,
      detail: `${completedChapters} of ${totalChapters} chapters completed`,
      route: '/syllabus',
    },
    {
      id: 'study-hours',
      label: 'Study Hours (7d)',
      value: `${weeklyHours} hrs`,
      detail: `${studySessions.length} total sessions logged`,
      route: '/focus',
    },
    {
      id: 'mock-avg',
      label: 'Mock Test Average',
      value:
        mockSummary.count > 0
          ? `${mockSummary.avgScore} / ${mockSummary.avgMaxMarks}`
          : 'No attempts yet',
      detail:
        mockSummary.count > 0
          ? `${mockSummary.avgPercent}% across ${mockSummary.count} attempts`
          : 'Create & attempt a test in Mock Tests',
      route: '/mock-tests',
    },
    {
      id: 'pending-tasks',
      label: 'Open Study Tasks',
      value: `${openTasksCount} ${openTasksCount === 1 ? 'task' : 'tasks'}`,
      detail: `${tasks.length} total tasks in planner`,
      route: '/planner',
    },
  ];

  async function handleToggleTask(taskId, completed) {
    if (!user?.uid) return;
    await toggleStudentTask(user.uid, taskId, completed);
  }

  return (
    <div className="dashboard-page">
      {dataError && <div className="status-banner is-error">{dataError}</div>}
      <WelcomeSection preparationMeter={preparationMeter} />
      <ExamSelector />
      <OverviewCards cards={overviewCards} />
      <SubjectProgress
        subjects={subjectProgress}
        examShortName={examMeta.shortName}
      />
      <UpcomingTasks tasks={tasks} onToggleTask={handleToggleTask} />
    </div>
  );
}
