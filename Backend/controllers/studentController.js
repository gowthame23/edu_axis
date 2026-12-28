export {
  getDashboard,
  getCourses,
  getGrades,
  getAttendance,
  getCourseDetails,
  getTeachers,
} from './student/academicsController.js';
export {
  getAssignments,
  submitAssignment,
  getSubmissionDetails,
  getStudyMaterials,
} from './student/courseworkController.js';
export {
  getTimetable,
  getSchedule,
  createLeaveRequest,
  getMyLeaveRequests,
  getAnnouncements,
  markAnnouncementAsRead,
  hideAnnouncement,
  clearAllAnnouncements,
  getLibraryResources,
} from './student/scheduleAndCommsController.js';
export {
  getFees,
  createFeeRazorpayOrder,
  verifyFeeRazorpayPayment,
  makePayment,
  downloadReceipt,
} from './student/feesController.js';
