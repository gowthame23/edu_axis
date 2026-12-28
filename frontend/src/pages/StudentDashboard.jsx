import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import DashboardHeader from '../components/DashboardHeader';
import DashboardFooter from '../components/DashboardFooter';
import NotificationToast from '../components/NotificationToast';
import CourseDetailsModal from '../components/student/CourseDetailsModal';
import StudentSidebar from '../components/student/StudentSidebar';
import StudentDashboardContent from '../components/student/StudentDashboardContent';
import { STUDENT_MODULES } from '../config/studentModules';
import { useStudentDashboard } from '../hooks/useStudentDashboard';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const dash = useStudentDashboard();
  const {
    location,
    sidebarOpen,
    setSidebarOpen,
    notification,
    hideNotification,
    showCourseModal,
    setShowCourseModal,
    selectedCourse,
    setSelectedCourse,
    courseDetails,
    setCourseDetails,
    courseDetailsLoading,
    fetchCourseDetails,
  } = dash;

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-violet-50 to-slate-100">
      {/* Header */}
      <DashboardHeader title="Student Portal" userRole="student" />

      {/* Notification Toast */}
      <NotificationToast
        notification={notification}
        onClose={hideNotification}
      />

      <div className="flex relative">
        <StudentSidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          location={location}
          navigate={navigate}
        />

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          {/* Toggle Sidebar Button */}
          <div className="bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle menu"
              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {sidebarOpen ? (
                <X className="w-5 h-5 text-slate-600" />
              ) : (
                <svg
                  className="w-5 h-5 text-slate-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>
            <p className="text-sm text-slate-600">
              {STUDENT_MODULES.find(
                (m) =>
                  location.pathname === `/student/${m.id}` ||
                  (m.id === 'home' && location.pathname === '/student'),
              )?.title || 'Dashboard'}
            </p>
          </div>

          {/* Content */}
          <div className="p-4 md:p-6 space-y-4 md:space-y-6">
            <StudentDashboardContent {...dash} navigate={navigate} />
          </div>
        </main>
      </div>

      {/* Course Details Modal */}
      <CourseDetailsModal
        showCourseModal={showCourseModal}
        setShowCourseModal={setShowCourseModal}
        selectedCourse={selectedCourse}
        setSelectedCourse={setSelectedCourse}
        courseDetails={courseDetails}
        setCourseDetails={setCourseDetails}
        courseDetailsLoading={courseDetailsLoading}
        fetchCourseDetails={fetchCourseDetails}
      />

      {/* Footer */}
      <DashboardFooter />
    </div>
  );
}
