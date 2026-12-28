import { Users, BookOpen, IndianRupee, GraduationCap } from 'lucide-react';

export default function AdminHomeView({
  users,
  courses,
  paymentStats,
  navigate,
}) {
  return (
    <div>
      {/* Welcome Banner */}
      <div className="bg-linear-to-r from-violet-600 to-violet-700 rounded-2xl p-8 mb-8 text-white shadow-lg">
        <h1 className="text-3xl font-bold mb-2">Administrator Dashboard</h1>
        <p className="text-purple-100">
          Complete control over your school management system.
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-violet-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Students</p>
              <p className="text-3xl font-bold text-violet-600 mt-1">
                {users.filter((u) => u.role === 'student').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-violet-100 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-violet-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Teachers</p>
              <p className="text-3xl font-bold text-green-600 mt-1">
                {users.filter((u) => u.role === 'teacher').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-orange-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Active Courses</p>
              <p className="text-3xl font-bold text-orange-600 mt-1">
                {courses.filter((c) => c.status === 'active').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-slate-100 hover:border-purple-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-600 text-sm">Total Revenue</p>
              <p className="text-3xl font-bold text-purple-600 mt-1">
                ₹
                {paymentStats.totalAmount
                  ? (paymentStats.totalAmount / 1000).toFixed(1) + 'K'
                  : '0'}
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <IndianRupee className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold text-slate-900 mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => navigate('/administrator/users')}
            className="flex items-center space-x-3 p-4 rounded-lg border border-slate-200 hover:border-purple-400 hover:bg-purple-50 transition-all group"
          >
            <Users className="w-5 h-5 text-purple-600" />
            <span className="text-slate-700 group-hover:text-purple-900 font-medium">
              Add New User
            </span>
          </button>
          <button
            onClick={() => navigate('/administrator/courses')}
            className="flex items-center space-x-3 p-4 rounded-lg border border-slate-200 hover:border-purple-400 hover:bg-purple-50 transition-all group"
          >
            <BookOpen className="w-5 h-5 text-purple-600" />
            <span className="text-slate-700 group-hover:text-purple-900 font-medium">
              Create Course
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
