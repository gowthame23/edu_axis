import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Users,
  BookOpen,
  BarChart3,
  Settings,
  Shield,
  Database,
  IndianRupee,
  Library,
  GraduationCap,
  Home,
  X,
  Mail,
  FileText,
  CreditCard,
  Award,
} from 'lucide-react';
import DashboardHeader from '../components/DashboardHeader';
import DashboardFooter from '../components/DashboardFooter';
import ClassManagement from '../components/ClassManagement.jsx';
import AdminLibraryManagement from '../components/adminComp/AdminLibraryManagement.jsx';
import TeacherSubjects from '../components/adminComp/TeacherSubjects.jsx';
import FeedbackDashboard from '../components/adminComp/FeedbackDashboard.jsx';
import FinancialAnalytics from '../components/adminComp/FinancialAnalytics.jsx';
import BulkImportExport from '../components/adminComp/BulkImportExport.jsx';
import AdminPaymentPlans from '../components/adminComp/AdminPaymentPlans.jsx';
import AdminHomeView from '../components/adminComp/AdminHomeView.jsx';
import AdminUsersView from '../components/adminComp/AdminUsersView.jsx';
import AdminFeesView from '../components/adminComp/AdminFeesView.jsx';
import AdminCoursesView from '../components/adminComp/AdminCoursesView.jsx';
import AdminLeaveView from '../components/adminComp/AdminLeaveView.jsx';
import AdminActionModals from '../components/adminComp/AdminActionModals.jsx';
import { useAdminUsersAndLeaves } from '../hooks/admin/useAdminUsersAndLeaves.js';
import { useAdminFees } from '../hooks/admin/useAdminFees.js';
import { useAdminCourses } from '../hooks/admin/useAdminCourses.js';

export default function AdminDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  // Menu starts closed on phones so it does not cover the page.
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 768,
  );
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
  };

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const usersState = useAdminUsersAndLeaves({
    locationPathname: location.pathname,
    showNotification,
  });
  const feesState = useAdminFees({
    locationPathname: location.pathname,
    showNotification,
  });
  const coursesState = useAdminCourses({
    users: usersState.users,
    locationPathname: location.pathname,
    showNotification,
  });

  const modules = [
    {
      id: 'home',
      icon: Home,
      title: 'Home',
      description: 'Overview and statistics',
    },
    {
      id: 'users',
      icon: Users,
      title: 'User Management',
      description: 'Manage students, teachers & staff',
    },
    {
      id: 'courses',
      icon: BookOpen,
      title: 'Course Management',
      description: 'Create and manage courses',
    },
    {
      id: 'teacher-subjects',
      icon: Award,
      title: 'Teacher Subjects',
      description: 'View subjects taught by teachers',
    },
    {
      id: 'fees',
      icon: IndianRupee,
      title: 'Fee Management',
      description: 'Manage fee structure & payments',
    },
    {
      id: 'payment-plans',
      icon: CreditCard,
      title: 'Payment Plans',
      description: 'Subscribe to school plans',
    },
    {
      id: 'financial-analytics',
      icon: BarChart3,
      title: 'Financial Analytics',
      description: 'Track payments & collections',
    },
    {
      id: 'classes',
      icon: GraduationCap,
      title: 'Class Management',
      description: 'Manage classes and sections',
    },
    {
      id: 'library',
      icon: Library,
      title: 'Library Management',
      description: 'Upload and manage library resources',
    },
    {
      id: 'leave',
      icon: Mail,
      title: 'Leave Requests',
      description: 'Review leave applications',
    },
    {
      id: 'feedback',
      icon: FileText,
      title: 'Feedback Dashboard',
      description: 'Review student feedback',
    },
    {
      id: 'bulk-import',
      icon: Database,
      title: 'Bulk Import/Export',
      description: 'Import/export data',
    },
  ];

  const renderMainContent = () => {
    switch (location.pathname) {
      case '/administrator':
      case '/administrator/home':
        return (
          <AdminHomeView
            users={usersState.users}
            courses={coursesState.courses}
            paymentStats={feesState.paymentStats}
            navigate={navigate}
          />
        );
      case '/administrator/users':
        return (
          <AdminUsersView
            {...usersState}
            fetchTeacherSubjects={coursesState.fetchTeacherSubjects}
          />
        );
      case '/administrator/fees':
        return <AdminFeesView {...feesState} />;
      case '/administrator/courses':
        return <AdminCoursesView {...coursesState} users={usersState.users} />;
      case '/administrator/classes':
        return <ClassManagement />;
      case '/administrator/teacher-subjects':
        return <TeacherSubjects />;
      case '/administrator/library':
        return <AdminLibraryManagement showNotification={showNotification} />;
      case '/administrator/leave':
        return <AdminLeaveView {...usersState} />;
      case '/administrator/financial-analytics':
        return <FinancialAnalytics showNotification={showNotification} />;
      case '/administrator/payment-plans':
        return <AdminPaymentPlans />;
      case '/administrator/feedback':
        return <FeedbackDashboard showNotification={showNotification} />;
      case '/administrator/bulk-import':
        return <BulkImportExport showNotification={showNotification} />;
      default:
        return (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">
              {modules.find((m) => location.pathname.includes(m.id))?.title}
            </h2>
            <p className="text-slate-600">
              {
                modules.find((m) => location.pathname.includes(m.id))
                  ?.description
              }
            </p>
            <div className="mt-6 p-8 bg-slate-50 rounded-lg text-center">
              <Settings className="w-16 h-16 text-purple-400 mx-auto mb-4" />
              <p className="text-slate-500">
                This feature is under development...
              </p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-50 via-violet-50 to-slate-100">
      {/* Header */}
      <DashboardHeader title="Administrator Portal" userRole="admin" />

      {/* Notification Toast */}
      {notification && (
        <div
          className={`fixed top-20 right-6 z-50 px-6 py-3 rounded-lg shadow-lg ${
            notification.type === 'success' ? 'bg-green-600' : 'bg-red-600'
          } text-white`}
        >
          {notification.message}
        </div>
      )}

      <div className="flex">
        {/* Sidebar */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/40 z-30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside
          className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 bg-white border-r border-slate-200 min-h-screen overflow-hidden fixed top-0 left-0 h-full z-40 md:static md:h-auto md:z-auto`}
        >
          <nav className="p-4 space-y-1">
            {modules.map((module) => (
              <button
                key={module.id}
                onClick={() => {
                  navigate(`/administrator/${module.id}`);
                  if (window.innerWidth < 768) setSidebarOpen(false);
                }}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                  location.pathname === `/administrator/${module.id}` ||
                  (module.id === 'home' &&
                    location.pathname === '/administrator')
                    ? 'bg-violet-600 text-white shadow-md'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <module.icon className="w-5 h-5" />
                <div className="text-left flex-1">
                  <p className="text-sm font-medium">{module.title}</p>
                </div>
              </button>
            ))}
          </nav>
        </aside>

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
              {modules.find(
                (m) =>
                  location.pathname === `/administrator/${m.id}` ||
                  (m.id === 'home' && location.pathname === '/administrator'),
              )?.title || 'Dashboard'}
            </p>
          </div>

          {/* Content */}
          <div className="p-6">{renderMainContent()}</div>
        </main>
      </div>

      {/* Footer */}
      <DashboardFooter />

      {/* Reject Leave Modal */}

      <AdminActionModals
        {...usersState}
        {...feesState}
        {...coursesState}
        showNotification={showNotification}
        notification={notification}
        setNotification={setNotification}
      />
    </div>
  );
}
