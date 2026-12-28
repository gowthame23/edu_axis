import { Users, BookOpen, GraduationCap, X, Trash2 } from 'lucide-react';

export default function AdminCourseDetailsModal({
  showCourseDetails,
  selectedCourse,
  setShowCourseDetails,
  setSelectedCourse,
  handleEditCourse,
  confirmDeleteCourse,
}) {
  return (
    <>
      {showCourseDetails && selectedCourse && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowCourseDetails(false);
                setSelectedCourse(null);
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="p-8">
              {/* Header */}
              <div className="text-center mb-8">
                <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-10 h-10 text-purple-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {selectedCourse.name}
                </h2>
                <p className="text-purple-600 font-semibold mt-2">
                  {selectedCourse.code}
                </p>
                <div className="flex items-center justify-center mt-3">
                  <span
                    className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      selectedCourse.status === 'active'
                        ? 'bg-green-100 text-green-700'
                        : selectedCourse.status === 'inactive'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {selectedCourse.status.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Details Grid */}
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="flex items-start space-x-3">
                    <Users className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Teacher
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedCourse.teacher || 'TBD'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <BookOpen className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Credits
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedCourse.credits}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <GraduationCap className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Grade
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedCourse.grade}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <Users className="w-5 h-5 text-purple-600 mt-1" />
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-medium">
                        Students Enrolled
                      </p>
                      <p className="text-sm text-slate-900 mt-1">
                        {selectedCourse.students || 0}
                      </p>
                    </div>
                  </div>
                </div>

                {selectedCourse.description && (
                  <div className="pt-4 border-t border-slate-200">
                    <p className="text-xs text-slate-500 uppercase font-medium mb-2">
                      Description
                    </p>
                    <p className="text-sm text-slate-700">
                      {selectedCourse.description}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-6 border-t border-slate-200">
                  <button
                    onClick={() => {
                      setShowCourseDetails(false);
                      handleEditCourse(selectedCourse);
                    }}
                    className="flex-1 bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 transition-colors font-medium"
                  >
                    Edit Course
                  </button>
                  <button
                    onClick={() => {
                      setShowCourseDetails(false);
                      confirmDeleteCourse(selectedCourse._id);
                    }}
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
