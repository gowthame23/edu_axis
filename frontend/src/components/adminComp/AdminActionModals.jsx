import { Users, BookOpen, Calendar, GraduationCap, X } from 'lucide-react';
import NotificationToast from '../NotificationToast';

export default function AdminActionModals({
  showRejectModal,
  setShowRejectModal,
  selectedLeaveForReject,
  setSelectedLeaveForReject,
  leaveRejectionReason,
  setLeaveRejectionReason,
  showNotification,
  handleLeaveDecision,
  showDeleteUserModal,
  setShowDeleteUserModal,
  setUserToDelete,
  handleDeleteUser,
  showDeleteFeeModal,
  setShowDeleteFeeModal,
  setFeeToDelete,
  handleDeleteFee,
  showDeleteCourseModal,
  setShowDeleteCourseModal,
  setCourseToDelete,
  handleDeleteCourse,
  showTeacherSubjects,
  setShowTeacherSubjects,
  teacherSubjectsData,
  setTeacherSubjectsData,
  teacherSubjectsLoading,
  notification,
  setNotification,
}) {
  return (
    <>
      {showRejectModal && selectedLeaveForReject && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Reject Leave Request
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              {selectedLeaveForReject.requesterId?.name} -{' '}
              {new Date(selectedLeaveForReject.startDate).toLocaleDateString()}{' '}
              to {new Date(selectedLeaveForReject.endDate).toLocaleDateString()}
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Rejection Reason *
              </label>
              <textarea
                value={leaveRejectionReason[selectedLeaveForReject._id] || ''}
                onChange={(e) =>
                  setLeaveRejectionReason({
                    ...leaveRejectionReason,
                    [selectedLeaveForReject._id]: e.target.value,
                  })
                }
                placeholder="Explain why this leave request is being rejected..."
                rows="4"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none resize-none"
                maxLength={300}
              />
              <p className="text-xs text-slate-500 mt-1">
                {
                  (leaveRejectionReason[selectedLeaveForReject._id] || '')
                    .length
                }
                /300
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedLeaveForReject(null);
                  setLeaveRejectionReason({});
                }}
                className="px-4 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  const reason =
                    leaveRejectionReason[selectedLeaveForReject._id] || '';
                  if (!reason.trim()) {
                    showNotification(
                      'Please provide a rejection reason',
                      'error',
                    );
                    return;
                  }
                  handleLeaveDecision(
                    selectedLeaveForReject._id,
                    'reject',
                    reason,
                  );
                  setShowRejectModal(false);
                  setSelectedLeaveForReject(null);
                  setLeaveRejectionReason({});
                }}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors font-medium"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete User Confirmation Modal */}
      {showDeleteUserModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Delete User
            </h3>
            <p className="text-slate-600 mb-6">
              Are you sure you want to delete this user? This action cannot be
              undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDeleteUserModal(false);
                  setUserToDelete(null);
                }}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteUser}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Fee Confirmation Modal */}
      {showDeleteFeeModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Delete Fee
            </h3>
            <p className="text-slate-600 mb-6">
              Are you sure you want to delete this fee? This action cannot be
              undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDeleteFeeModal(false);
                  setFeeToDelete(null);
                }}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteFee}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Course Confirmation Modal */}
      {showDeleteCourseModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-900 mb-2">
              Delete Course
            </h3>
            <p className="text-slate-600 mb-6">
              Are you sure you want to delete this course? This action cannot be
              undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDeleteCourseModal(false);
                  setCourseToDelete(null);
                }}
                className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteCourse}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Teacher Subjects Modal */}
      {showTeacherSubjects && teacherSubjectsData && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowTeacherSubjects(false);
                setTeacherSubjectsData(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors z-10"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="p-8">
              {/* Header */}
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-violet-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-10 h-10 text-violet-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {teacherSubjectsData.teacher.name}
                </h2>
                <p className="text-slate-600 mt-1">
                  {teacherSubjectsData.teacher.email}
                </p>
                <div className="flex items-center justify-center space-x-4 mt-4">
                  <div className="bg-violet-50 px-4 py-2 rounded-lg">
                    <p className="text-xs text-violet-600 uppercase font-medium">
                      Total Subjects
                    </p>
                    <p className="text-2xl font-bold text-violet-700 mt-1">
                      {teacherSubjectsData.totalSubjects}
                    </p>
                  </div>
                  <div className="bg-green-50 px-4 py-2 rounded-lg">
                    <p className="text-xs text-green-600 uppercase font-medium">
                      Active Subjects
                    </p>
                    <p className="text-2xl font-bold text-green-700 mt-1">
                      {teacherSubjectsData.activeSubjects}
                    </p>
                  </div>
                </div>
              </div>

              {/* Subjects List */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg text-slate-900 border-b pb-2">
                  Subjects Teaching
                </h3>
                {teacherSubjectsLoading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600 mx-auto"></div>
                    <p className="text-slate-500 mt-4">Loading subjects...</p>
                  </div>
                ) : teacherSubjectsData.subjects.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                    {teacherSubjectsData.subjects.map((subject) => (
                      <div
                        key={subject._id}
                        className="bg-slate-50 p-4 rounded-lg border border-slate-200 hover:shadow-md transition-all"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h4 className="font-semibold text-slate-900">
                                {subject.name}
                              </h4>
                              <span
                                className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                  subject.status === 'active'
                                    ? 'bg-green-100 text-green-700'
                                    : subject.status === 'inactive'
                                      ? 'bg-orange-100 text-orange-700'
                                      : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {subject.status}
                              </span>
                            </div>
                            <p className="text-sm text-slate-600 mb-3">
                              {subject.code}
                            </p>
                            {subject.description && (
                              <p className="text-sm text-slate-600 mb-3">
                                {subject.description}
                              </p>
                            )}
                            <div className="flex items-center space-x-4 text-sm text-slate-600">
                              <div className="flex items-center space-x-1">
                                <GraduationCap className="w-4 h-4" />
                                <span>Grade {subject.grade}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <BookOpen className="w-4 h-4" />
                                <span>{subject.credits} Credits</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Users className="w-4 h-4" />
                                <span>{subject.students} Students</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-4 h-4" />
                                <span>{subject.semester}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-slate-50 rounded-lg">
                    <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">
                      No subjects assigned to this teacher yet
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {notification && (
        <NotificationToast
          notification={notification}
          onClose={() => setNotification(null)}
        />
      )}
    </>
  );
}
