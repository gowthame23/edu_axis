import React from 'react';
import StudentInbox from '../StudentInbox';
import StudentHome from './StudentHome';
import StudentCourses from './StudentCourses';
import StudentAssignments from './StudentAssignments';
import StudentGrades from './StudentGrades';
import StudentAttendance from './StudentAttendance';
import StudentTimetable from './StudentTimetable';
import StudentSchedule from './StudentSchedule';
import StudentAnnouncements from './StudentAnnouncements';
import StudentLibrary from './StudentLibrary';
import StudentLeave from './StudentLeave';
import StudentFees from './StudentFees';
import StudentMaterials from './StudentMaterials';
import CourseRegistration from './CourseRegistration';
import StudentFeedbackDashboard from './StudentFeedbackDashboard';
import PerformanceAnalytics from './PerformanceAnalytics';

import { STUDENT_MODULES } from '../../config/studentModules';

export default function StudentDashboardContent(props) {
  const {
    location,
    navigate,
    user,
    stats,
    loading,
    error,
    fetchDashboardData,
    courses,
    coursesLoading,
    openCourseDetails,
    handleDropCourse,
    showNotification,
    assignments,
    assignmentsLoading,
    fees,
    feesLoading,
    payments,
    feeSummary,
    showPaymentForm,
    setShowPaymentForm,
    selectedFee,
    setSelectedFee,
    paymentFormData,
    setPaymentFormData,
    handlePaymentSubmit,
    handleDownloadReceipt,
    grades,
    gradesLoading,
    attendance,
    attendanceLoading,
    timetable,
    timetableLoading,
    announcements,
    announcementsLoading,
    fetchAnnouncements,
    socketRef,
    library,
    libraryLoading,
    fetchLibrary,
    leaveRequests,
    leaveRequestsLoading,
    showLeaveForm,
    setShowLeaveForm,
    leaveFormData,
    setLeaveFormData,
    handleLeaveSubmit,
    leaveCurrentPage,
    setLeaveCurrentPage,
    leaveRequestsPerPage,
  } = props;

  switch (location.pathname) {
    case '/student':
    case '/student/home':
      return (
        <StudentHome
          user={user}
          stats={stats}
          loading={loading}
          error={error}
          fetchDashboardData={fetchDashboardData}
        />
      );

    case '/student/courses':
      return (
        <StudentCourses
          courses={courses}
          coursesLoading={coursesLoading}
          openCourseDetails={openCourseDetails}
          handleDropCourse={handleDropCourse}
          showNotification={showNotification}
        />
      );

    case '/student/assignments':
      return (
        <StudentAssignments
          assignments={assignments}
          assignmentsLoading={assignmentsLoading}
          showNotification={showNotification}
        />
      );

    case '/student/fees':
      return (
        <StudentFees
          fees={fees}
          feesLoading={feesLoading}
          payments={payments}
          feeSummary={feeSummary}
          showPaymentForm={showPaymentForm}
          setShowPaymentForm={setShowPaymentForm}
          selectedFee={selectedFee}
          setSelectedFee={setSelectedFee}
          paymentFormData={paymentFormData}
          setPaymentFormData={setPaymentFormData}
          handlePaymentSubmit={handlePaymentSubmit}
          handleDownloadReceipt={handleDownloadReceipt}
        />
      );

    case '/student/grades':
      return <StudentGrades grades={grades} gradesLoading={gradesLoading} />;

    case '/student/attendance':
      return (
        <StudentAttendance
          attendance={attendance}
          attendanceLoading={attendanceLoading}
        />
      );

    case '/student/timetable':
      return (
        <StudentTimetable
          timetable={timetable}
          timetableLoading={timetableLoading}
        />
      );
    case '/student/schedule':
      return <StudentSchedule />;

    case '/student/announcements':
      return (
        <StudentAnnouncements
          announcements={announcements}
          announcementsLoading={announcementsLoading}
          onAnnouncementsUpdate={fetchAnnouncements}
          showNotification={showNotification}
        />
      );

    case '/student/messages':
      return (
        <div>
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-slate-900 mb-2">Messages</h1>
            <p className="text-slate-600">Chat with your teachers</p>
          </div>
          <StudentInbox user={user} socket={socketRef.current} />
        </div>
      );

    case '/student/library':
      return (
        <StudentLibrary
          library={library}
          libraryLoading={libraryLoading}
          onSearch={(params) => fetchLibrary(params)}
        />
      );

    case '/student/leave':
      return (
        <StudentLeave
          leaveRequests={leaveRequests}
          leaveRequestsLoading={leaveRequestsLoading}
          showLeaveForm={showLeaveForm}
          setShowLeaveForm={setShowLeaveForm}
          leaveFormData={leaveFormData}
          setLeaveFormData={setLeaveFormData}
          handleLeaveSubmit={handleLeaveSubmit}
          leaveCurrentPage={leaveCurrentPage}
          setLeaveCurrentPage={setLeaveCurrentPage}
          leaveRequestsPerPage={leaveRequestsPerPage}
        />
      );

    case '/student/materials':
      return <StudentMaterials />;

    case '/student/enrollment':
      return (
        <CourseRegistration
          studentId={user?._id}
          showNotification={showNotification}
        />
      );

    case '/student/feedback':
      return (
        <StudentFeedbackDashboard
          studentId={user?._id}
          showNotification={showNotification}
        />
      );

    case '/student/performance':
      return <PerformanceAnalytics studentId={user?._id} />;

    default:
      return (
        <div className="bg-white rounded-xl shadow-md p-12 text-center border border-slate-100">
          <div className="w-16 h-16 bg-violet-100 rounded-full flex items-center justify-center mx-auto mb-4">
            {STUDENT_MODULES.find((m) => location.pathname.includes(m.id))
              ?.icon &&
              React.createElement(
                STUDENT_MODULES.find((m) => location.pathname.includes(m.id))
                  .icon,
                {
                  className: 'w-8 h-8 text-violet-600',
                },
              )}
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {
              STUDENT_MODULES.find((m) => location.pathname.includes(m.id))
                ?.title
            }
          </h2>
          <p className="text-slate-600 mb-6">This feature is coming soon!</p>
          <button
            onClick={() => navigate('/student/home')}
            className="px-6 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg transition-colors font-medium"
          >
            Back to Dashboard
          </button>
        </div>
      );
  }
}
