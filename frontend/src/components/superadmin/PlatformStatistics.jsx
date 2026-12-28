import { Users, TrendingUp } from 'lucide-react';

const PlatformStatistics = ({ stats }) => {
  if (!stats) return <div>Loading...</div>;

  const totalSchools = stats.schools?.total || 0;
  const activeSchools = stats.schools?.active || 0;
  const inactiveSchools = stats.schools?.inactive || 0;
  const suspendedSchools = stats.schools?.suspended || 0;
  const byPlan = stats.schools?.byPlan || {};

  const totalUsers = stats.users?.total || 0;
  const totalStudents = stats.users?.students || 0;
  const totalTeachers = stats.users?.teachers || 0;
  const totalAdmins = stats.users?.admins || 0;
  const avgStudentsPerSchool = stats.users?.averageStudentsPerSchool || 0;
  const avgTeachersPerSchool = stats.users?.averageTeachersPerSchool || 0;

  const totalCourses = stats.resources?.courses || 0;
  const totalAssignments = stats.resources?.assignments || 0;
  const totalAttendance = stats.resources?.attendanceRecords || 0;

  const schoolActivationRate =
    totalSchools > 0
      ? ((activeSchools / totalSchools) * 100).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      <div className="bg-linear-to-r from-red-600 to-pink-600 rounded-2xl p-7 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold">
              Platform Statistics
            </h2>
            <p className="text-red-100 mt-2">
              Users and schools overview across the platform.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-lg text-sm font-medium">
            <TrendingUp className="w-4 h-4" />
            <span>
              Growth month: +{stats.growth?.newUsersThisMonth || 0} users
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Schools</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">
            {totalSchools}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {schoolActivationRate}% active
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active Schools</p>
          <p className="text-3xl font-bold text-emerald-600 mt-1">
            {activeSchools}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {inactiveSchools} inactive, {suspendedSchools} suspended
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Users</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">
            {totalUsers.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            {totalStudents.toLocaleString()} students
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <p className="text-sm text-slate-500">New Schools (30d)</p>
          <p className="text-3xl font-bold text-violet-600 mt-1">
            {stats.growth?.newSchoolsThisMonth || 0}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            New users: {stats.growth?.newUsersThisMonth || 0}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-5">
            Users Distribution
          </h3>
          <div className="space-y-4">
            {[
              { label: 'Students', value: totalStudents, color: 'bg-violet-500' },
              {
                label: 'Teachers',
                value: totalTeachers,
                color: 'bg-emerald-500',
              },
              { label: 'Admins', value: totalAdmins, color: 'bg-violet-500' },
            ].map((item) => (
              <div key={item.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm text-slate-700">{item.label}</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {item.value.toLocaleString()}
                  </span>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{
                      width: `${(item.value / Math.max(totalUsers, 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Avg Students/School</p>
              <p className="text-xl font-bold text-slate-900">
                {avgStudentsPerSchool}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Avg Teachers/School</p>
              <p className="text-xl font-bold text-slate-900">
                {avgTeachersPerSchool}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900 mb-5">
            Schools Breakdown
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Active</span>
              <span className="font-semibold text-slate-900">
                {activeSchools}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Inactive</span>
              <span className="font-semibold text-slate-900">
                {inactiveSchools}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Suspended</span>
              <span className="font-semibold text-slate-900">
                {suspendedSchools}
              </span>
            </div>
          </div>
          <h4 className="text-sm font-semibold text-slate-700 mt-6 mb-3">
            Plan Distribution (count only)
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Trial</p>
              <p className="text-lg font-bold text-slate-900">
                {byPlan.trial || 0}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Basic</p>
              <p className="text-lg font-bold text-slate-900">
                {byPlan.basic || 0}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Premium</p>
              <p className="text-lg font-bold text-slate-900">
                {byPlan.premium || 0}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 border border-slate-200">
              <p className="text-xs text-slate-500">Enterprise</p>
              <p className="text-lg font-bold text-slate-900">
                {byPlan.enterprise || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900 mb-5">
          Resource Overview
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
            <p className="text-sm text-slate-600">Courses</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {totalCourses.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
            <p className="text-sm text-slate-600">Assignments</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {totalAssignments.toLocaleString()}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
            <p className="text-sm text-slate-600">Attendance Records</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {totalAttendance.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlatformStatistics;
