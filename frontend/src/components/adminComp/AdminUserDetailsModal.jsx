import {
  BookOpen,
  Calendar,
  GraduationCap,
  X,
  Mail,
  Phone,
  MapPin,
  Trash2,
} from 'lucide-react';

export default function AdminUserDetailsModal({
  showUserDetails,
  selectedUser,
  setShowUserDetails,
  setIsEditUserMode,
  setShowUserForm,
  confirmDeleteUser,
  fetchTeacherSubjects,
  resetUserForm,
}) {
  return (
    <>
      {showUserDetails && selectedUser && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowUserDetails(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="p-8">
              {/* Header */}
              <div className="text-center mb-8">
                <div
                  className={`w-20 h-20 rounded-full flex items-center justify-center text-white font-bold text-2xl mx-auto mb-4 ${
                    selectedUser.role === 'student'
                      ? 'bg-violet-500'
                      : 'bg-green-500'
                  }`}
                >
                  {selectedUser.name.charAt(0)}
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {selectedUser.name}
                </h2>
                <p className="text-slate-600 mt-1">{selectedUser.email}</p>
                <div className="flex items-center justify-center space-x-2 mt-3">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      selectedUser.role === 'student'
                        ? 'bg-violet-100 text-violet-800'
                        : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {selectedUser.role.charAt(0).toUpperCase() +
                      selectedUser.role.slice(1)}
                  </span>
                </div>
              </div>

              {/* Details Grid */}
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start space-x-3">
                    <Mail className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Email Address
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedUser.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Phone className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Phone Number
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedUser.phone}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Calendar className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Date of Birth
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedUser.dateOfBirth}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <MapPin className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Address
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedUser.address}
                      </p>
                    </div>
                  </div>

                  {selectedUser.role === 'student' && (
                    <>
                      <div className="flex items-start space-x-3">
                        <GraduationCap className="w-5 h-5 text-purple-600 mt-1" />
                        <div>
                          <p className="text-xs text-slate-500 uppercase font-medium">
                            Grade
                          </p>
                          <p className="text-sm text-slate-900 mt-1">
                            {selectedUser.grade}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3">
                        <Calendar className="w-5 h-5 text-purple-600 mt-1" />
                        <div>
                          <p className="text-xs text-slate-500 uppercase font-medium">
                            Enrollment Date
                          </p>
                          <p className="text-sm text-slate-900 mt-1">
                            {selectedUser.enrollmentDate}
                          </p>
                        </div>
                      </div>
                    </>
                  )}

                  {selectedUser.role === 'teacher' && (
                    <>
                      <div className="flex items-start space-x-3">
                        <BookOpen className="w-5 h-5 text-purple-600 mt-1" />
                        <div>
                          <p className="text-xs text-slate-500 uppercase font-medium">
                            Subject
                          </p>
                          <p className="text-sm text-slate-900 mt-1">
                            {selectedUser.subject}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3">
                        <Calendar className="w-5 h-5 text-purple-600 mt-1" />
                        <div>
                          <p className="text-xs text-slate-500 uppercase font-medium">
                            Join Date
                          </p>
                          <p className="text-sm text-slate-900 mt-1">
                            {selectedUser.joinDate}
                          </p>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-6 border-t border-slate-200">
                  {selectedUser.role === 'teacher' && (
                    <button
                      onClick={() => {
                        setShowUserDetails(false);
                        fetchTeacherSubjects(selectedUser.id);
                      }}
                      className="flex-1 bg-violet-600 text-white py-2 rounded-lg hover:bg-violet-700 transition-colors font-medium flex items-center justify-center space-x-2"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>View Subjects</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setShowUserDetails(false);
                      setShowUserForm(true);
                      setIsEditUserMode(true);
                      resetUserForm({
                        name: selectedUser.name,
                        email: selectedUser.email,
                        role: selectedUser.role,
                        studentId: selectedUser.studentId || '',
                        teacherId: selectedUser.teacherId || '',
                        phone: selectedUser.phone || '',
                        grade: selectedUser.grade || '',
                        section: selectedUser.section || '',
                        dateOfBirth: selectedUser.dateOfBirth
                          ? new Date(selectedUser.dateOfBirth)
                              .toISOString()
                              .split('T')[0]
                          : '',
                        address: selectedUser.address || '',
                      });
                    }}
                    className="flex-1 bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition-colors font-medium"
                  >
                    Edit User
                  </button>
                  <button
                    onClick={() => confirmDeleteUser(selectedUser.id)}
                    className="px-4 bg-red-100 text-red-700 py-2 rounded-lg hover:bg-red-200 transition-colors font-medium flex items-center space-x-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
