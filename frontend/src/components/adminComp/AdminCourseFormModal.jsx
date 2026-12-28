import { BookOpen, X } from 'lucide-react';

export default function AdminCourseFormModal({
  showCourseForm,
  setShowCourseForm,
  isEditMode,
  setIsEditMode,
  setSelectedCourse,
  resetCourseForm,
  handleCourseFormSubmit,
  handleUpdateCourse,
  handleCreateCourse,
  registerCourse,
  courseErrors,
  users,
  coursesLoading,
}) {
  return (
    <>
      {showCourseForm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowCourseForm(false);
                setIsEditMode(false);
                setSelectedCourse(null);
                resetCourseForm();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors z-10"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="p-8">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-8 h-8 text-purple-600" />
                </div>
                <h2 className="text-3xl font-bold text-slate-900">
                  {isEditMode ? 'Edit Course' : 'Add New Course'}
                </h2>
                <p className="text-slate-600 mt-2">
                  {isEditMode
                    ? 'Update course information'
                    : 'Create a new course'}
                </p>
              </div>

              <form
                onSubmit={handleCourseFormSubmit(
                  isEditMode ? handleUpdateCourse : handleCreateCourse,
                )}
                className="space-y-5"
              >
                {/* Course Name and Code */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Course Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      {...registerCourse('name')}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                        courseErrors.name
                          ? 'border-red-500'
                          : 'border-slate-300'
                      }`}
                      placeholder="e.g., Introduction to Computer Science"
                    />
                    {courseErrors.name && (
                      <p className="mt-1 text-sm text-red-600">
                        {courseErrors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Course Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      {...registerCourse('code')}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all uppercase ${
                        courseErrors.code
                          ? 'border-red-500'
                          : 'border-slate-300'
                      }`}
                      placeholder="e.g., CS-101"
                      maxLength={10}
                      disabled={isEditMode}
                    />
                    {courseErrors.code && (
                      <p className="mt-1 text-sm text-red-600">
                        {courseErrors.code.message}
                      </p>
                    )}
                    {isEditMode && (
                      <p className="mt-1 text-xs text-slate-500">
                        Course code cannot be changed
                      </p>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Description
                  </label>
                  <textarea
                    {...registerCourse('description')}
                    rows={3}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                      courseErrors.description
                        ? 'border-red-500'
                        : 'border-slate-300'
                    }`}
                    placeholder="Brief description of the course..."
                    maxLength={500}
                  />
                  {courseErrors.description && (
                    <p className="mt-1 text-sm text-red-600">
                      {courseErrors.description.message}
                    </p>
                  )}
                </div>

                {/* Teacher Selection */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Assign Teacher
                  </label>
                  <select
                    {...registerCourse('teacherId')}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all bg-white ${
                      courseErrors.teacher
                        ? 'border-red-500'
                        : 'border-slate-300'
                    }`}
                  >
                    <option value="">Select a teacher (optional)</option>
                    {users
                      .filter((u) => u.role === 'teacher')
                      .map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.name} - {teacher.email}
                        </option>
                      ))}
                  </select>
                  {courseErrors.teacher && (
                    <p className="mt-1 text-sm text-red-600">
                      {courseErrors.teacher.message}
                    </p>
                  )}
                  {users.filter((u) => u.role === 'teacher').length === 0 && (
                    <p className="mt-1 text-xs text-amber-600">
                      No teachers available. Add teachers first.
                    </p>
                  )}
                </div>

                {/* Credits, Semester, Status */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Credits <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      {...registerCourse('credits')}
                      min={1}
                      max={6}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all ${
                        courseErrors.credits
                          ? 'border-red-500'
                          : 'border-slate-300'
                      }`}
                    />
                    {courseErrors.credits && (
                      <p className="mt-1 text-sm text-red-600">
                        {courseErrors.credits.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Grade <span className="text-red-500">*</span>
                    </label>
                    <select
                      {...registerCourse('grade')}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all bg-white ${
                        courseErrors.grade
                          ? 'border-red-500'
                          : 'border-slate-300'
                      }`}
                    >
                      <option value="">Select grade</option>
                      {[...Array(12)].map((_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1}
                        </option>
                      ))}
                    </select>
                    {courseErrors.grade && (
                      <p className="mt-1 text-sm text-red-600">
                        {courseErrors.grade.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Status <span className="text-red-500">*</span>
                    </label>
                    <select
                      {...registerCourse('status')}
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all bg-white ${
                        courseErrors.status
                          ? 'border-red-500'
                          : 'border-slate-300'
                      }`}
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="archived">Archived</option>
                    </select>
                    {courseErrors.status && (
                      <p className="mt-1 text-sm text-red-600">
                        {courseErrors.status.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCourseForm(false);
                      setIsEditMode(false);
                      setSelectedCourse(null);
                      resetCourseForm();
                    }}
                    className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={coursesLoading}
                    className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {coursesLoading
                      ? isEditMode
                        ? 'Updating...'
                        : 'Creating...'
                      : isEditMode
                        ? 'Update Course'
                        : 'Create Course'}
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
