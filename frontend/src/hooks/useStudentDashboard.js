import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import { getSocketBaseUrl } from '../config/runtime';
import { useAuth } from '../context/AuthContext';
import { studentAPI } from '../services/api';
import { useNotification } from './useNotification';
import { useStudentFeePayments } from './useStudentFeePayments';

export function useStudentDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState({
    totalCourses: 0,
    attendance: 0,
    completedAssignments: 0,
    totalAssignments: 0,
    pendingAssignments: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Menu starts closed on phones so it does not cover the page.
  const [sidebarOpen, setSidebarOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 768,
  );

  // Module-specific states
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [grades, setGrades] = useState([]);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [attendance, setAttendance] = useState(null);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [timetable, setTimetable] = useState(null);
  const [timetableLoading, setTimetableLoading] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(false);
  const [library, setLibrary] = useState(null);
  const [libraryLoading, setLibraryLoading] = useState(false);
  const socketRef = useRef(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const joinedRef = useRef(null);

  // Leave Request States
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveRequestsLoading, setLeaveRequestsLoading] = useState(false);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [leaveFormData, setLeaveFormData] = useState({
    type: 'casual',
    startDate: '',
    endDate: '',
    reason: '',
  });
  const [leaveCurrentPage, setLeaveCurrentPage] = useState(1);
  const leaveRequestsPerPage = 5;

  // Course Details Modal States
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseDetails, setCourseDetails] = useState(null);
  const [courseDetailsLoading, setCourseDetailsLoading] = useState(false);

  const { notification, showNotification, hideNotification } =
    useNotification();
  const feeState = useStudentFeePayments({
    user,
    pathname: location.pathname,
    showNotification,
  });

  // Fetch Courses (now fetches enrollments to show only enrolled courses)
  const fetchCourses = useCallback(async () => {
    try {
      setCoursesLoading(true);
      const studentId = user?._id || user?.id;
      const response = await studentAPI.getEnrollments(studentId);
      if (response.data.success) {
        // Map enrollments to course format with enrollmentId
        const enrolledCourses = (response.data.data || []).map(
          (enrollment) => ({
            ...enrollment.courseId,
            enrollmentId: enrollment._id, // Add enrollmentId for dropping courses
            enrollmentStatus: enrollment.status,
          }),
        );
        setCourses(enrolledCourses);
      } else {
        showNotification(
          response.data.message || 'Failed to load courses',
          'error',
        );
      }
    } catch (error) {
      console.error('Error fetching enrolled courses:', error);
      const errorMsg =
        error.response?.data?.message ||
        error.message ||
        'Failed to load enrolled courses';
      showNotification(errorMsg, 'error');
    } finally {
      setCoursesLoading(false);
    }
  }, [showNotification, user]);

  // Fetch Course Details
  const fetchCourseDetails = useCallback(
    async (courseId) => {
      try {
        setCourseDetailsLoading(true);
        setCourseDetails(null);
        const response = await studentAPI.getCourseDetails(courseId);
        if (response.data.success) {
          setCourseDetails(response.data.course);
        } else {
          showNotification(
            response.data.message || 'Failed to load course details',
            'error',
          );
        }
      } catch (error) {
        console.error('Error fetching course details:', error);
        const errorMsg =
          error.response?.data?.message ||
          error.message ||
          'Failed to load course details';
        showNotification(errorMsg, 'error');
      } finally {
        setCourseDetailsLoading(false);
      }
    },
    [showNotification],
  );

  const openCourseDetails = (course) => {
    setSelectedCourse(course);
    setShowCourseModal(true);
    if (course?._id) {
      fetchCourseDetails(course._id);
    }
  };

  // Handle dropping/unenrolling from a course
  const handleDropCourse = useCallback(
    async (enrollmentId, courseName) => {
      if (
        !window.confirm(
          `Are you sure you want to drop "${courseName}"? This action cannot be undone.`,
        )
      ) {
        return;
      }

      try {
        const response = await studentAPI.dropCourse(enrollmentId);

        if (response.data.success) {
          showNotification('Course dropped successfully', 'success');
          // Refresh the courses list
          fetchCourses();
        } else {
          showNotification(
            response.data.message || 'Failed to drop course',
            'error',
          );
        }
      } catch (error) {
        console.error('Error dropping course:', error);
        const errorMsg =
          error.response?.data?.message ||
          error.message ||
          'Failed to drop course';
        showNotification(errorMsg, 'error');
      }
    },
    [showNotification, fetchCourses],
  );

  // Fetch Grades
  const fetchGrades = useCallback(async () => {
    try {
      setGradesLoading(true);
      const studentId = user?._id || user?.id || user?.studentId;
      const response = await studentAPI.getGrades(studentId);
      if (response.data.success) {
        setGrades(response.data.grades || []);
      }
    } catch (error) {
      console.error('Error fetching grades:', error);
      showNotification('Failed to load grades', 'error');
    } finally {
      setGradesLoading(false);
    }
  }, [user, showNotification]);

  // Fetch Attendance
  const fetchAttendance = useCallback(async () => {
    try {
      setAttendanceLoading(true);
      const studentId = user?._id || user?.id || user?.studentId;
      const response = await studentAPI.getAttendance(studentId);
      if (response.data.success) {
        setAttendance(response.data.attendance);
      }
    } catch (error) {
      console.error('Error fetching attendance:', error);
      showNotification('Failed to load attendance', 'error');
    } finally {
      setAttendanceLoading(false);
    }
  }, [user, showNotification]);

  // Fetch Assignments
  const fetchAssignments = useCallback(async () => {
    try {
      setAssignmentsLoading(true);
      const studentId = user?._id || user?.id || user?.studentId;
      const response = await studentAPI.getAssignments(studentId);
      if (response.data.success) {
        setAssignments(response.data.assignments || []);
      }
    } catch (error) {
      console.error('Error fetching assignments:', error);
      showNotification('Failed to load assignments', 'error');
    } finally {
      setAssignmentsLoading(false);
    }
  }, [user, showNotification]);

  // Fetch Timetable
  const fetchTimetable = useCallback(async () => {
    try {
      setTimetableLoading(true);
      const response = await studentAPI.getTimetable();
      if (response.data.success) {
        setTimetable(response.data.timetable);
      }
    } catch (error) {
      console.error('Error fetching timetable:', error);
      showNotification('Failed to load timetable', 'error');
    } finally {
      setTimetableLoading(false);
    }
  }, [showNotification]);

  // Fetch Announcements
  const fetchAnnouncements = useCallback(async () => {
    try {
      setAnnouncementsLoading(true);
      const response = await studentAPI.getAnnouncements();
      if (response.data.success) {
        setAnnouncements(response.data.announcements || []);
      }
    } catch (error) {
      console.error('Error fetching announcements:', error);
      showNotification('Failed to load announcements', 'error');
    } finally {
      setAnnouncementsLoading(false);
    }
  }, [showNotification]);

  // Fetch Library
  const fetchLibrary = useCallback(
    async (params = {}) => {
      try {
        setLibraryLoading(true);
        const response = await studentAPI.getLibrary(params);
        if (response.data.success) {
          setLibrary(response.data.library);
        } else {
          showNotification(
            response.data.message || 'Failed to load library',
            'error',
          );
        }
      } catch (error) {
        console.error('Error fetching library:', error);
        const errorMsg =
          error.response?.data?.message ||
          error.message ||
          'Failed to load library';
        showNotification(errorMsg, 'error');
      } finally {
        setLibraryLoading(false);
      }
    },
    [showNotification],
  );

  // Fetch Leave Requests
  const fetchLeaveRequests = useCallback(async () => {
    try {
      setLeaveRequestsLoading(true);
      const response = await studentAPI.getLeaveRequests();
      if (response.data.success) {
        setLeaveRequests(response.data.leaveRequests || []);
      }
    } catch (error) {
      console.error('Error fetching leave requests:', error);
      showNotification('Failed to load leave requests', 'error');
    } finally {
      setLeaveRequestsLoading(false);
    }
  }, [showNotification]);

  // Submit leave request
  const handleLeaveSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      // Frontend validation for dates
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const start = new Date(leaveFormData.startDate);
      const end = new Date(leaveFormData.endDate);

      if (!leaveFormData.startDate || !leaveFormData.endDate) {
        showNotification('Please select both start and end dates', 'error');
        return;
      }
      if (start < today) {
        showNotification('Start date cannot be in the past', 'error');
        return;
      }
      if (end < start) {
        showNotification('End date cannot be before start date', 'error');
        return;
      }
      try {
        const response = await studentAPI.createLeaveRequest(leaveFormData);
        if (response.data.success) {
          showNotification('Leave request submitted successfully', 'success');
          setShowLeaveForm(false);
          setLeaveFormData({
            type: 'casual',
            startDate: '',
            endDate: '',
            reason: '',
          });
          fetchLeaveRequests();
        }
      } catch (error) {
        console.error('Error submitting leave request:', error);
        showNotification(
          error.response?.data?.message || 'Failed to submit leave request',
          'error',
        );
      }
    },
    [leaveFormData, showNotification, fetchLeaveRequests],
  );

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const studentId = user?._id || user?.id || user?.studentId;

      if (!studentId) {
        throw new Error('Student ID not found');
      }

      const response = await studentAPI.getDashboard(studentId);

      if (response.data.success) {
        setStats(response.data.stats);
      } else {
        throw new Error(
          response.data.message || 'Failed to fetch dashboard data',
        );
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError(
        error.response?.data?.message ||
          error.message ||
          'Failed to load dashboard data',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  // Initialize Socket.IO connection once
  useEffect(() => {
    if (!socketRef.current) {
      const socket = io(getSocketBaseUrl(), { withCredentials: true });
      socketRef.current = socket;
      socket.on('connect', () => setSocketConnected(true));
      socket.on('disconnect', () => setSocketConnected(false));
      // Join room after socket connects if user present
      socket.on('connect', () => {
        if (user) {
          try {
            const joinId = user._id || user.id; // Prefer database _id for socket room
            if (!joinId) {
              console.warn('No MongoDB _id found on user for socket join');
            } else {
              socket.emit('join', { userId: joinId });
              joinedRef.current = joinId;
            }
          } catch (err) {
            console.error('Socket join error', err);
          }
        }
      });
    }
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocketConnected(false);
        joinedRef.current = null;
      }
    };
  }, []);

  // Ensure we join the user room when user becomes available after initial connect
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    const joinId = user?._id || user?.id;
    if (socketConnected && joinId && joinedRef.current !== joinId) {
      try {
        socket.emit('join', { userId: joinId });
        joinedRef.current = joinId;
      } catch (err) {
        console.error('Deferred socket join error', err);
      }
    }
  }, [socketConnected, user]);

  // Fetch data when switching modules
  useEffect(() => {
    if (!user) return;

    switch (location.pathname) {
      case '/student/courses':
        fetchCourses();
        break;
      case '/student/grades':
        fetchGrades();
        break;
      case '/student/attendance':
        fetchAttendance();
        break;
      case '/student/assignments':
        fetchAssignments();
        break;
      case '/student/timetable':
        fetchTimetable();
        break;
      case '/student/announcements':
        fetchAnnouncements();
        break;
      case '/student/library':
        fetchLibrary();
        break;
      case '/student/leave':
        fetchLeaveRequests();
        setLeaveCurrentPage(1); // Reset to first page when opening leave module
        break;
      default:
        break;
    }
  }, [user, location.pathname]);

  // Responsive: auto-collapse sidebar on narrower (half-screen) widths
  useEffect(() => {
    const handleResize = () => {
      // Treat < 1100px as half / constrained view for side-by-side testing
      if (window.innerWidth < 1100) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Realtime: Listen for attendance updates and refresh when relevant
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || location.pathname !== '/student/attendance') return;
    const handler = (payload) => {
      const myId = user?._id || user?.id || user?.studentId;
      if (!myId) return;
      if (String(payload.studentId) === String(myId)) {
        fetchAttendance();
      }
    };
    socket.on('attendanceUpdated', handler);
    return () => {
      socket.off('attendanceUpdated', handler);
    };
  }, [location.pathname, user]);

  // Realtime: Listen for assignment creation events (teacher emits) and refresh if viewing assignments
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !user) return;
    // Incoming private messages
    const msgHandler = (payload) => {
      const sender =
        payload?.sender?.name || payload?.sender?.email || 'Someone';
      const text = payload?.text || '';
      showNotification(`${sender}: ${text}`, 'success');
    };
    socket.on('message:received', msgHandler);
    const handler = (payload) => {
      // Only react if assignment targets the student's grade
      if (!payload || String(payload.grade) !== String(user.grade)) return;
      // Refresh list if on assignments module; else skip to avoid unnecessary requests
      if (location.pathname === '/student/assignments') {
        fetchAssignments();
      }
    };
    socket.on('assignmentCreated', handler);
    return () => {
      socket.off('assignmentCreated', handler);
      socket.off('message:received', msgHandler);
    };
  }, [location.pathname, user]);

  // Realtime: Listen for announcement creation events (teacher posts) and refresh if viewing announcements
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !user) return;
    const handler = (payload) => {
      // Only react if announcement is for student's grade
      if (!payload || String(payload.grade) !== String(user.grade)) return;
      // Refresh announcements if on that module
      if (location.pathname === '/student/announcements') {
        fetchAnnouncements();
      }
    };
    socket.on('announcementCreated', handler);
    return () => {
      socket.off('announcementCreated', handler);
    };
  }, [location.pathname, user]);

  return {
    user,
    location,
    stats,
    loading,
    error,
    sidebarOpen,
    setSidebarOpen,
    courses,
    coursesLoading,
    grades,
    gradesLoading,
    attendance,
    attendanceLoading,
    assignments,
    assignmentsLoading,
    timetable,
    timetableLoading,
    announcements,
    announcementsLoading,
    library,
    libraryLoading,
    socketRef,
    leaveRequests,
    leaveRequestsLoading,
    showLeaveForm,
    setShowLeaveForm,
    leaveFormData,
    setLeaveFormData,
    leaveCurrentPage,
    setLeaveCurrentPage,
    leaveRequestsPerPage,
    showCourseModal,
    setShowCourseModal,
    selectedCourse,
    setSelectedCourse,
    courseDetails,
    setCourseDetails,
    courseDetailsLoading,
    notification,
    showNotification,
    hideNotification,
    fetchDashboardData,
    fetchCourseDetails,
    openCourseDetails,
    handleDropCourse,
    fetchAnnouncements,
    fetchLibrary,
    handleLeaveSubmit,
    ...feeState,
  };
}
