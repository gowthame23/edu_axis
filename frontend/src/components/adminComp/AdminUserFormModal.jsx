import { X, Phone, UserPlus } from 'lucide-react';

export default function AdminUserFormModal({
  showUserForm,
  setShowUserForm,
  isEditUserMode,
  setIsEditUserMode,
  setSelectedUser,
  resetUserForm,
  handleUserFormSubmit,
  handleCreateUser,
  registerUser,
  userErrors,
  currentUserRole,
  usersLoading,
  setUserValue,
}) {
  return (
    <>
      {showUserForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowUserForm(false);
                setIsEditUserMode(false);
                setSelectedUser(null);
                resetUserForm();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors z-10"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="p-8">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserPlus className="w-8 h-8 text-purple-600" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900">
                  {isEditUserMode ? 'Edit User' : 'Add New User'}
                </h2>
                <p className="text-slate-600 mt-2">
                  {isEditUserMode
                    ? 'Update user information'
                    : 'Create a new account for student, teacher, or admin'}
                </p>
              </div>

              <form
                onSubmit={handleUserFormSubmit(handleCreateUser)}
                className="space-y-5"
              >
                {/* Role Selection */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    User Role
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {['student', 'teacher', 'admin'].map((role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setUserValue('role', role)}
                        className={`py-2 px-4 rounded-lg font-medium transition-all ${
                          currentUserRole === role
                            ? 'bg-purple-600 text-white shadow-md'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {role.charAt(0).toUpperCase() + role.slice(1)}
                      </button>
                    ))}
                  </div>
                  {userErrors.role && (
                    <p className="mt-1 text-sm text-red-600">
                      {userErrors.role.message}
                    </p>
                  )}
                </div>

                {/* Full Name */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Full Name
                  </label>
                  <input
                    type="text"
                    {...registerUser('name')}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                      userErrors.name ? 'border-red-500' : 'border-slate-300'
                    }`}
                    placeholder="Enter full name"
                  />
                  {userErrors.name && (
                    <p className="mt-1 text-sm text-red-600">
                      {userErrors.name.message}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Email Address
                  </label>
                  <input
                    type="text"
                    {...registerUser('email')}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                      userErrors.email ? 'border-red-500' : 'border-slate-300'
                    }`}
                    placeholder="Enter email address"
                    autoComplete="email"
                  />
                  {userErrors.email && (
                    <p className="mt-1 text-sm text-red-600">
                      {userErrors.email.message}
                    </p>
                  )}
                </div>

                {/* Phone and DOB in Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      {...registerUser('phone')}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                        userErrors.phone ? 'border-red-500' : 'border-slate-300'
                      }`}
                      placeholder="1234567890"
                      maxLength={10}
                    />
                    {userErrors.phone && (
                      <p className="mt-1 text-sm text-red-600">
                        {userErrors.phone.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Date of Birth (DD-MM-YYYY)
                    </label>
                    <input
                      type="text"
                      {...registerUser('dateOfBirth')}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                        userErrors.dateOfBirth
                          ? 'border-red-500'
                          : 'border-slate-300'
                      }`}
                      placeholder="DD-MM-YYYY"
                      maxLength={10}
                    />
                    {userErrors.dateOfBirth && (
                      <p className="mt-1 text-sm text-red-600">
                        {userErrors.dateOfBirth.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Student-specific fields */}
                {currentUserRole === 'student' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Grade
                      </label>
                      <select
                        {...registerUser('grade')}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all bg-white ${
                          userErrors.grade
                            ? 'border-red-500'
                            : 'border-slate-300'
                        }`}
                      >
                        <option value="">Select grade</option>
                        {[...Array(12)].map((_, i) => (
                          <option key={i + 1} value={String(i + 1)}>
                            {i + 1}
                          </option>
                        ))}
                      </select>
                      {userErrors.grade && (
                        <p className="mt-1 text-sm text-red-600">
                          {userErrors.grade.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Section (optional)
                      </label>
                      <select
                        {...registerUser('section')}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all bg-white"
                      >
                        <option value="">Select section</option>
                        {['A', 'B', 'C', 'D'].map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Password */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Password
                  </label>
                  <input
                    type="password"
                    {...registerUser('password')}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                      userErrors.password
                        ? 'border-red-500'
                        : 'border-slate-300'
                    }`}
                    placeholder="Create a strong password"
                  />
                  {userErrors.password && (
                    <p className="mt-1 text-sm text-red-600">
                      {userErrors.password.message}
                    </p>
                  )}
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserForm(false);
                      resetUserForm();
                    }}
                    className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={usersLoading}
                    className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {usersLoading ? 'Creating User...' : 'Create User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
