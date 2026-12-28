import {
  Users,
  Search,
  Filter,
  Plus,
  Eye,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import StatusBadge from './StatusBadge';

export default function SuperAdminSchoolsView({
  dashboardData,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  filteredSchools,
  setShowCreateSchool,
  handleSchoolClick,
  handleUpdateSchoolStatus,
}) {
  return (
    <div>
      {/* Header with Stats */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              School Management
            </h2>
            <p className="text-slate-600 mt-1">
              Manage all schools on the platform
            </p>
          </div>
          <button
            onClick={() => setShowCreateSchool(true)}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add School</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-violet-50 p-4 rounded-lg border border-violet-100">
            <p className="text-violet-600 text-sm font-medium">Total Schools</p>
            <p className="text-2xl font-bold text-violet-700 mt-1">
              {dashboardData?.totalSchools || 0}
            </p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg border border-green-100">
            <p className="text-green-600 text-sm font-medium">Active</p>
            <p className="text-2xl font-bold text-green-700 mt-1">
              {dashboardData?.activeSchools || 0}
            </p>
          </div>
          <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-100">
            <p className="text-yellow-600 text-sm font-medium">Inactive</p>
            <p className="text-2xl font-bold text-yellow-700 mt-1">
              {
                (dashboardData?.schools || []).filter(
                  (s) => s.status === 'inactive',
                ).length
              }
            </p>
          </div>
          <div className="bg-red-50 p-4 rounded-lg border border-red-100">
            <p className="text-red-600 text-sm font-medium">Suspended</p>
            <p className="text-2xl font-bold text-red-700 mt-1">
              {
                (dashboardData?.schools || []).filter(
                  (s) => s.status === 'suspended',
                ).length
              }
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search schools by name, code, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-10 pr-8 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-4 text-sm text-slate-600">
          Showing {filteredSchools.length} of{' '}
          {dashboardData?.schools?.length || 0} schools
        </div>
      </div>

      {/* Schools Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                School
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Code
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Users
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Subscription
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-200">
            {filteredSchools.map((school) => {
              const schoolId = school._id || school.id;
              return (
                <tr
                  key={schoolId}
                  className="hover:bg-slate-50 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        {school.name}
                      </div>
                      <div className="text-sm text-slate-500">
                        {school.email}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-900">
                    {school.code}
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-slate-900">
                      <div>👨‍🎓 {school.stats?.totalStudents || 0}</div>
                      <div>👨‍🏫 {school.stats?.totalTeachers || 0}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-violet-100 text-violet-800 capitalize">
                      {school.subscription?.plan || 'trial'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={school.status} />
                  </td>
                  <td className="px-6 py-4 text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleSchoolClick(school)}
                      className="text-violet-600 hover:text-violet-900"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() =>
                        handleUpdateSchoolStatus(
                          schoolId,
                          school.status === 'active' ? 'suspended' : 'active',
                        )
                      }
                      className="text-orange-600 hover:text-orange-900"
                      title={
                        school.status === 'active' ? 'Suspend' : 'Activate'
                      }
                    >
                      {school.status === 'active' ? (
                        <XCircle className="w-4 h-4" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
