import {
  Users,
  BookOpen,
  GraduationCap,
  Search,
  Filter,
  Trash2,
} from 'lucide-react';
import AdminCourseFormModal from './AdminCourseFormModal';
import AdminCourseDetailsModal from './AdminCourseDetailsModal';

export default function AdminCoursesView({
  courses,
  filteredCourses,
  coursesLoading,
  coursesError,
  courseSearchQuery,
  setCourseSearchQuery,
  courseStatusFilter,
  setCourseStatusFilter,
  currentCoursePage,
  setCurrentCoursePage,
  coursesPerPage,
  setIsEditMode,
  setSelectedCourse,
  resetCourseForm,
  setShowCourseForm,
  handleViewCourseDetails,
  handleEditCourse,
  confirmDeleteCourse,
  showCourseForm,
  isEditMode,
  handleCourseFormSubmit,
  handleUpdateCourse,
  handleCreateCourse,
  registerCourse,
  courseErrors,
  users,
  showCourseDetails,
  selectedCourse,
  setShowCourseDetails,
}) {
  return (
    <div>
      {/* Header with Stats */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Course Management
            </h2>
            <p className="text-slate-600 mt-1">
              Create and manage all courses in the system
            </p>
          </div>
          <button
            onClick={() => {
              setIsEditMode(false);
              setSelectedCourse(null);
              resetCourseForm();
              setShowCourseForm(true);
            }}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Add New Course</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-violet-50 p-4 rounded-lg border border-violet-100">
            <p className="text-violet-600 text-sm font-medium">Total Courses</p>
            <p className="text-2xl font-bold text-violet-700 mt-1">
              {courses.length}
            </p>
          </div>
          <div className="bg-green-50 p-4 rounded-lg border border-green-100">
            <p className="text-green-600 text-sm font-medium">Active Courses</p>
            <p className="text-2xl font-bold text-green-700 mt-1">
              {courses.filter((c) => c.status === 'active').length}
            </p>
          </div>
          <div className="bg-orange-50 p-4 rounded-lg border border-orange-100">
            <p className="text-orange-600 text-sm font-medium">
              Inactive Courses
            </p>
            <p className="text-2xl font-bold text-orange-700 mt-1">
              {courses.filter((c) => c.status === 'inactive').length}
            </p>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
            <p className="text-purple-600 text-sm font-medium">
              Archived Courses
            </p>
            <p className="text-2xl font-bold text-purple-700 mt-1">
              {courses.filter((c) => c.status === 'archived').length}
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
              placeholder="Search by course name, code, or teacher..."
              value={courseSearchQuery}
              onChange={(e) => setCourseSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <select
              value={courseStatusFilter}
              onChange={(e) => setCourseStatusFilter(e.target.value)}
              className="pl-10 pr-8 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-4 text-sm text-slate-600">
          Showing {filteredCourses.length} of {courses.length} courses
        </div>
      </div>

      {/* Courses Grid */}
      <div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {coursesLoading ? (
            <div className="col-span-full bg-white rounded-xl shadow-md p-12 text-center">
              <p className="text-slate-500">Loading courses...</p>
            </div>
          ) : coursesError ? (
            <div className="col-span-full bg-white rounded-xl shadow-md p-12 text-center">
              <p className="text-red-600">{coursesError}</p>
            </div>
          ) : filteredCourses.length > 0 ? (
            (() => {
              const indexOfLastCourse = currentCoursePage * coursesPerPage;
              const indexOfFirstCourse = indexOfLastCourse - coursesPerPage;
              const currentCourses = filteredCourses.slice(
                indexOfFirstCourse,
                indexOfLastCourse,
              );
              return currentCourses.map((course) => (
                <div
                  key={course._id}
                  className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden border border-slate-100"
                >
                  <div className="p-6">
                    {/* Course Header */}
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-slate-900 mb-1">
                          {course.name}
                        </h3>
                        <p className="text-sm font-medium text-purple-600">
                          {course.code}
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 text-xs font-semibold rounded-full ${
                          course.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : course.status === 'inactive'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {course.status}
                      </span>
                    </div>

                    {/* Course Details */}
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-sm text-slate-600">
                        <Users className="w-4 h-4 mr-2 text-slate-400" />
                        <span>Teacher: {course.teacher || 'TBD'}</span>
                      </div>
                      <div className="flex items-center text-sm text-slate-600">
                        <BookOpen className="w-4 h-4 mr-2 text-slate-400" />
                        <span>Credits: {course.credits}</span>
                      </div>
                      <div className="flex items-center text-sm text-slate-600">
                        <GraduationCap className="w-4 h-4 mr-2 text-slate-400" />
                        <span>Grade: {course.grade}</span>
                      </div>
                    </div>

                    {course.description && (
                      <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                        {course.description}
                      </p>
                    )}

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-4 border-t border-slate-100">
                      <button
                        onClick={() => handleViewCourseDetails(course)}
                        className="flex-1 px-3 py-2 text-sm bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors font-medium"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => handleEditCourse(course)}
                        className="px-3 py-2 text-sm bg-violet-50 text-violet-600 rounded-lg hover:bg-violet-100 transition-colors font-medium"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => confirmDeleteCourse(course._id)}
                        aria-label="Delete course"
                        className="px-3 py-2 text-sm bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors font-medium"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ));
            })()
          ) : (
            <div className="col-span-full bg-white rounded-xl shadow-md p-12 text-center">
              <BookOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 mb-4">No courses found</p>
              <button
                onClick={() => {
                  setIsEditMode(false);
                  setSelectedCourse(null);
                  resetCourseForm();
                  setShowCourseForm(true);
                }}
                className="inline-flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Add Your First Course</span>
              </button>
            </div>
          )}
        </div>

        {/* Courses Pagination */}
        {filteredCourses.length > coursesPerPage && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-600">
                Showing {(currentCoursePage - 1) * coursesPerPage + 1} to{' '}
                {Math.min(
                  currentCoursePage * coursesPerPage,
                  filteredCourses.length,
                )}{' '}
                of {filteredCourses.length} courses
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() =>
                    setCurrentCoursePage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentCoursePage === 1}
                  className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>

                <div className="flex items-center space-x-1">
                  {Array.from(
                    {
                      length: Math.ceil(
                        filteredCourses.length / coursesPerPage,
                      ),
                    },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentCoursePage(page)}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        currentCoursePage === page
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
                    setCurrentCoursePage((prev) =>
                      Math.min(
                        prev + 1,
                        Math.ceil(filteredCourses.length / coursesPerPage),
                      ),
                    )
                  }
                  disabled={
                    currentCoursePage ===
                    Math.ceil(filteredCourses.length / coursesPerPage)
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
      <AdminCourseFormModal
        showCourseForm={showCourseForm}
        setShowCourseForm={setShowCourseForm}
        isEditMode={isEditMode}
        setIsEditMode={setIsEditMode}
        setSelectedCourse={setSelectedCourse}
        resetCourseForm={resetCourseForm}
        handleCourseFormSubmit={handleCourseFormSubmit}
        handleUpdateCourse={handleUpdateCourse}
        handleCreateCourse={handleCreateCourse}
        registerCourse={registerCourse}
        courseErrors={courseErrors}
        users={users}
        coursesLoading={coursesLoading}
      />
      <AdminCourseDetailsModal
        showCourseDetails={showCourseDetails}
        selectedCourse={selectedCourse}
        setShowCourseDetails={setShowCourseDetails}
        setSelectedCourse={setSelectedCourse}
        handleEditCourse={handleEditCourse}
        confirmDeleteCourse={confirmDeleteCourse}
      />
    </div>
  );
}
