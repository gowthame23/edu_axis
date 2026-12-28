import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import DashboardHeader from '../components/DashboardHeader';
import DashboardFooter from '../components/DashboardFooter';
import SuperAdminAnalytics from '../components/SuperAdminAnalytics';
import SuperAdminHomeView from '../components/superadmin/SuperAdminHomeView';
import SuperAdminSchoolsView from '../components/superadmin/SuperAdminSchoolsView';
import PlatformStatistics from '../components/superadmin/PlatformStatistics';
import SuperAdminSettings from '../components/superadmin/SuperAdminSettings';
import SchoolDetailsModal from '../components/superadmin/SchoolDetailsModal';
import CreateSchoolModal from '../components/superadmin/CreateSchoolModal';
import api from '../services/api';
import {
  LayoutDashboard,
  Building2,
  BarChart3,
  Settings,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
} from 'lucide-react';

const SuperAdminDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [, setActiveTab] = useState('overview');
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [showCreateSchool, setShowCreateSchool] = useState(false);
  // Menu starts closed on phones so it does not cover the page.
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 768,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Sidebar modules
  const modules = [
    {
      id: 'home',
      title: 'Dashboard',
      icon: LayoutDashboard,
      path: '/superadmin/home',
    },
    {
      id: 'analytics',
      title: 'Subscriptions',
      icon: TrendingUp,
      path: '/superadmin/analytics',
    },
    {
      id: 'schools',
      title: 'Schools',
      icon: Building2,
      path: '/superadmin/schools',
    },
    {
      id: 'statistics',
      title: 'Statistics',
      icon: BarChart3,
      path: '/superadmin/statistics',
    },
    {
      id: 'settings',
      title: 'Settings',
      icon: Settings,
      path: '/superadmin/settings',
    },
  ];

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, statsRes] = await Promise.all([
        api.get('/superadmin/dashboard'),
        api.get('/superadmin/statistics'),
      ]);

      setDashboardData({
        ...dashboardRes.data.data,
        platformStats: statsRes.data.data,
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleSchoolClick = (school) => {
    setSelectedSchool(school);
    setActiveTab('details');
  };

  const handleUpdateSchoolStatus = async (schoolId, status) => {
    const id = schoolId || selectedSchool?._id || selectedSchool?.id;
    if (!id) {
      console.error('Cannot update school status: missing school id');
      return;
    }

    try {
      await api.patch(`/superadmin/schools/${id}/status`, { status });
      await fetchDashboardData();
    } catch (error) {
      console.error('Error updating school status:', error);
    }
  };

  // Filter schools based on search and status
  const filteredSchools = (dashboardData?.schools || []).filter((school) => {
    const matchesSearch =
      school.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      school.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      school.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' || school.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Main content rendering based on route
  const renderMainContent = () => {
    switch (location.pathname) {
      case '/superadmin':
      case '/superadmin/home':
        return (
          <SuperAdminHomeView
            dashboardData={dashboardData}
            navigate={navigate}
          />
        );

      case '/superadmin/schools':
        return (
          <SuperAdminSchoolsView
            dashboardData={dashboardData}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            filteredSchools={filteredSchools}
            setShowCreateSchool={setShowCreateSchool}
            handleSchoolClick={handleSchoolClick}
            handleUpdateSchoolStatus={handleUpdateSchoolStatus}
          />
        );

      case '/superadmin/analytics':
        return (
          <div>
            <SuperAdminAnalytics />
          </div>
        );

      case '/superadmin/statistics':
        return (
          <div>
            <PlatformStatistics stats={dashboardData?.platformStats} />
          </div>
        );

      case '/superadmin/settings':
        return (
          <div>
            <SuperAdminSettings />
          </div>
        );

      default:
        return (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-semibold">Page not found</h2>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading platform dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardHeader title="EduAxis Platform" userRole="superadmin" />

      <div className="flex">
        {/* Sidebar */}
        {/* On phones the open menu slides over the page instead of squeezing it */}
        {sidebarOpen && (
          <>
            <div className="w-20 shrink-0 md:hidden" />
            <div
              className="fixed inset-0 bg-slate-900/40 z-30 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          </>
        )}
        <aside
          className={`${
            sidebarOpen
              ? 'w-64 fixed left-0 top-0 h-full z-40 md:sticky md:h-auto md:z-auto'
              : 'w-20 sticky top-0'
          } shrink-0 bg-white border-r border-slate-200 min-h-screen transition-all duration-300 md:top-0`}
        >
          {/* Toggle Button */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle menu"
            className="w-full p-4 flex items-center justify-center hover:bg-slate-50 transition-colors border-b border-slate-200"
          >
            {sidebarOpen ? (
              <ChevronLeft className="w-5 h-5 text-slate-600" />
            ) : (
              <ChevronRight className="w-5 h-5 text-slate-600" />
            )}
          </button>

          {/* Navigation Modules */}
          <nav className="p-4 space-y-2">
            {modules.map((module) => {
              const Icon = module.icon;
              const isActive =
                location.pathname === module.path ||
                (module.path === '/superadmin/home' &&
                  location.pathname === '/superadmin');

              return (
                <button
                  key={module.id}
                  onClick={() => navigate(module.path)}
                  title={module.title}
                  aria-label={module.title}
                  className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-red-600 text-white shadow-md'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-600'}`}
                  />
                  {sidebarOpen && (
                    <span className="font-medium">{module.title}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-8">
          <div className="max-w-7xl mx-auto">{renderMainContent()}</div>
        </main>
      </div>

      <DashboardFooter />

      {/* Modals */}
      {showCreateSchool && (
        <CreateSchoolModal
          onClose={() => setShowCreateSchool(false)}
          onSuccess={() => {
            setShowCreateSchool(false);
            fetchDashboardData();
          }}
        />
      )}

      {selectedSchool && (
        <SchoolDetailsModal
          school={selectedSchool}
          onClose={() => setSelectedSchool(null)}
          onUpdateStatus={handleUpdateSchoolStatus}
          fetchDashboardData={fetchDashboardData}
        />
      )}
    </div>
  );
};

export default SuperAdminDashboard;
