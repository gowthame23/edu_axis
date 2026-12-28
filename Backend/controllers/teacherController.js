export {
  getDashboard,
  getCourses,
  getStudents,
} from './teacher/dashboardAndCoursesController.js';
export {
  markAttendance,
  getAttendanceForCourse,
  submitGrades,
  getAssignments,
  getSubmissionsForAssignment,
  createAssignment,
} from './teacher/academicsController.js';
export {
  getTeacherTimetable,
  createScheduleEntry,
  getMySchedule,
  deleteScheduleEntry,
  createLibraryResource,
  listMyLibraryResources,
} from './teacher/scheduleAndLibraryController.js';
export {
  postAnnouncement,
  getAnnouncements,
  deleteAnnouncement,
  applyLeave,
  getLeaveRequests,
  uploadStudyMaterial,
  getMyStudyMaterials,
  deleteStudyMaterial,
} from './teacher/commsAndMaterialsController.js';
