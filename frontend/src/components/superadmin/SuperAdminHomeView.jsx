import {
  Building2,
  Users,
  BarChart3,
  TrendingUp,
  BookOpen,
  GraduationCap,
} from 'lucide-react';

export default function SuperAdminHomeView({ dashboardData, navigate }) {
  return (
    <div>
      {/* Welcome Banner */}
      <div className="bg-linear-to-r from-red-600 to-pink-600 rounded-2xl p-8 mb-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">Platform Control Center</h1>
        <p className="text-red-100">
          Complete oversight of all schools and platform-wide operations.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-violet-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Schools</p>
              <p className="text-3xl font-bold text-violet-600 mt-1">
                {dashboardData?.totalSchools || 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {dashboardData?.activeSchools || 0} active
              </p>
            </div>
            <div className="w-12 h-12 bg-violet-100 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-violet-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Students</p>
              <p className="text-3xl font-bold text-green-600 mt-1">
                {dashboardData?.totalStudents || 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Across all schools</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Teachers</p>
              <p className="text-3xl font-bold text-purple-600 mt-1">
                {dashboardData?.totalTeachers || 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Across all schools</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Courses</p>
              <p className="text-3xl font-bold text-orange-600 mt-1">
                {dashboardData?.totalCourses || 0}
              </p>
              <p className="text-xs text-slate-500 mt-1">Active courses</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Subscription Distribution */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-slate-900">
            Subscription Distribution
          </h2>
          <TrendingUp className="w-5 h-5 text-slate-400" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries(dashboardData?.subscriptionStats || {}).map(
            ([plan, count]) => (
              <div
                key={plan}
                className="text-center p-4 bg-linear-to-br from-slate-50 to-slate-100 rounded-lg border border-slate-200"
              >
                <div className="text-3xl font-bold text-slate-900">{count}</div>
                <div className="text-sm text-slate-600 capitalize mt-1">
                  {plan} Plan
                </div>
              </div>
            ),
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-slate-900 mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => navigate('/superadmin/schools')}
            className="flex items-center space-x-3 p-4 rounded-lg border border-slate-200 hover:border-red-400 hover:bg-red-50 transition-all group"
          >
            <Building2 className="w-5 h-5 text-red-600" />
            <span className="text-slate-700 group-hover:text-red-900 font-medium">
              Manage Schools
            </span>
          </button>
          <button
            onClick={() => navigate('/superadmin/statistics')}
            className="flex items-center space-x-3 p-4 rounded-lg border border-slate-200 hover:border-red-400 hover:bg-red-50 transition-all group"
          >
            <BarChart3 className="w-5 h-5 text-red-600" />
            <span className="text-slate-700 group-hover:text-red-900 font-medium">
              View Analytics
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
