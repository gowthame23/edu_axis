import { Users, Search, Filter, Eye, Trash2, UserPlus } from 'lucide-react';
import AdminUserDetailsModal from './AdminUserDetailsModal';
import AdminUserFormModal from './AdminUserFormModal';

export default function AdminUsersView({
  users,
  filteredUsers,
  usersLoading,
  usersError,
  searchQuery,
  setSearchQuery,
  roleFilter,
  setRoleFilter,
  currentUserPage,
  setCurrentUserPage,
  usersPerPage,
  setIsEditUserMode,
  setSelectedUser,
  resetUserForm,
  setShowUserForm,
  handleViewDetails,
  setUserValue,
  confirmDeleteUser,
  fetchTeacherSubjects,
  showUserDetails,
  selectedUser,
  setShowUserDetails,
  showUserForm,
  isEditUserMode,
  handleUserFormSubmit,
  handleCreateUser,
  registerUser,
  userErrors,
  currentUserRole,
}) {
  return (
    <div>
      {/* Header with Stats */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              User Management
            </h2>
            <p className="text-slate-600 mt-1">
              Manage students, teachers, and staff members
            </p>
          </div>
          <button
            onClick={() => setShowUserForm(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add New User</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-violet-50 p-4 rounded-lg border border-violet-100">
            <p className="text-violet-600 text-sm font-medium">Total Students</p>
            <p className="text-2xl font-bold text-violet-700 mt-1">
              {users.filter((u) => u.role === 'student').length}
            </p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg border border-green-100">
            <p className="text-green-600 text-sm font-medium">Total Teachers</p>
            <p className="text-2xl font-bold text-green-700 mt-1">
              {users.filter((u) => u.role === 'teacher').length}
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
              placeholder="Search by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Role Filter */}
          <div className="relative">
            <Filter className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="pl-10 pr-8 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">All Roles</option>
              <option value="student">Students</option>
              <option value="teacher">Teachers</option>
              <option value="admin">Admins</option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-4 text-sm text-slate-600">
          Showing {filteredUsers.length} of {users.length} users
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {usersLoading ? (
                <tr>
                  <td
                    colSpan="4"
                    className="px-6 py-8 text-center text-slate-500"
                  >
                    Loading users...
                  </td>
                </tr>
              ) : usersError ? (
                <tr>
                  <td
                    colSpan="4"
                    className="px-6 py-8 text-center text-red-600"
                  >
                    {usersError}
                  </td>
                </tr>
              ) : filteredUsers.length > 0 ? (
                (() => {
                  const indexOfLastUser = currentUserPage * usersPerPage;
                  const indexOfFirstUser = indexOfLastUser - usersPerPage;
                  const currentUsers = filteredUsers.slice(
                    indexOfFirstUser,
                    indexOfLastUser,
                  );
                  return currentUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                              user.role === 'student'
                                ? 'bg-violet-500'
                                : user.role === 'teacher'
                                  ? 'bg-green-500'
                                  : 'bg-purple-500'
                            }`}
                          >
                            {(user.name || '?').charAt(0)}
                          </div>
                          <div className="ml-3">
                            <p className="text-sm font-medium text-slate-900">
                              {user.name || 'Unnamed'}
                            </p>
                            <p className="text-xs text-slate-500">
                              {user.phone || '—'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm text-slate-900">{user.email}</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            user.role === 'student'
                              ? 'bg-violet-100 text-violet-800'
                              : user.role === 'teacher'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-purple-100 text-purple-800'
                          }`}
                        >
                          {user.role
                            ? user.role.charAt(0).toUpperCase() +
                              user.role.slice(1)
                            : '—'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center space-x-3">
                          <button
                            onClick={() => handleViewDetails(user)}
                            className="text-purple-600 hover:text-purple-900 font-medium flex items-center space-x-1"
                          >
                            <Eye className="w-4 h-4" />
                            <span>View</span>
                          </button>
                          <button
                            onClick={() => confirmDeleteUser(user.id)}
                            className="text-red-600 hover:text-red-900 font-medium flex items-center space-x-1"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ));
                })()
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center">
                    <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500">
                      No users found matching your criteria
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {filteredUsers.length > usersPerPage && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-600">
                Showing {(currentUserPage - 1) * usersPerPage + 1} to{' '}
                {Math.min(currentUserPage * usersPerPage, filteredUsers.length)}{' '}
                of {filteredUsers.length} users
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() =>
                    setCurrentUserPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentUserPage === 1}
                  className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>

                {/* Page Numbers */}
                <div className="flex items-center space-x-1">
                  {Array.from(
                    {
                      length: Math.ceil(filteredUsers.length / usersPerPage),
                    },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentUserPage(page)}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        currentUserPage === page
                          ? 'bg-purple-600 text-white'
                          : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() =>
                    setCurrentUserPage((prev) =>
                      Math.min(
                        prev + 1,
                        Math.ceil(filteredUsers.length / usersPerPage),
                      ),
                    )
                  }
                  disabled={
                    currentUserPage ===
                    Math.ceil(filteredUsers.length / usersPerPage)
                  }
                  className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <AdminUserDetailsModal
        showUserDetails={showUserDetails}
        selectedUser={selectedUser}
        setShowUserDetails={setShowUserDetails}
        setIsEditUserMode={setIsEditUserMode}
        setShowUserForm={setShowUserForm}
        confirmDeleteUser={confirmDeleteUser}
        fetchTeacherSubjects={fetchTeacherSubjects}
        resetUserForm={resetUserForm}
      />
      <AdminUserFormModal
        showUserForm={showUserForm}
        setShowUserForm={setShowUserForm}
        isEditUserMode={isEditUserMode}
        setIsEditUserMode={setIsEditUserMode}
        setSelectedUser={setSelectedUser}
        resetUserForm={resetUserForm}
        handleUserFormSubmit={handleUserFormSubmit}
        handleCreateUser={handleCreateUser}
        registerUser={registerUser}
        userErrors={userErrors}
        currentUserRole={currentUserRole}
        usersLoading={usersLoading}
        setUserValue={setUserValue}
      />
    </div>
  );
}
