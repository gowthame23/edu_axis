import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { adminAPI } from '../../services/api';
import { courseSchema } from '../../components/adminComp/adminSchemas';

export function useAdminCourses({ users, locationPathname, showNotification }) {
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [showCourseDetails, setShowCourseDetails] = useState(false);
  const [showDeleteCourseModal, setShowDeleteCourseModal] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState(null);
  const [courseSearchQuery, setCourseSearchQuery] = useState('');
  const [courseStatusFilter, setCourseStatusFilter] = useState('all');
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState('');
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentCoursePage, setCurrentCoursePage] = useState(1);
  const coursesPerPage = 9;

  // Teacher Subjects Modal States
  const [showTeacherSubjects, setShowTeacherSubjects] = useState(false);
  const [teacherSubjectsData, setTeacherSubjectsData] = useState(null);
  const [teacherSubjectsLoading, setTeacherSubjectsLoading] = useState(false);

  const {
    register: registerCourse,
    handleSubmit: handleCourseFormSubmit,
    reset: resetCourseForm,
    setValue: setCourseValue,
    formState: { errors: courseErrors },
  } = useForm({
    resolver: yupResolver(courseSchema),
    defaultValues: {
      name: '',
      code: '',
      description: '',
      teacher: '',
      teacherId: '',
      credits: 3,
      grade: 1,
      status: 'active',
    },
  });

  const fetchCourses = async () => {
    setCoursesLoading(true);
    setCoursesError('');
    try {
      const res = await adminAPI.getCourses();
      const coursesData = res.data?.courses || [];
      setCourses(coursesData);
      setFilteredCourses(coursesData);
    } catch (err) {
      console.error('Failed to fetch courses:', err);
      setCoursesError(err.response?.data?.message || 'Failed to fetch courses');
    } finally {
      setCoursesLoading(false);
    }
  };

  useEffect(() => {
    if (locationPathname === '/administrator/courses') {
      fetchCourses();
    }
  }, [locationPathname]);

  const fetchTeacherSubjects = async (teacherId) => {
    setTeacherSubjectsLoading(true);
    try {
      const res = await adminAPI.getTeacherSubjects(teacherId);
      setTeacherSubjectsData(res.data);
      setShowTeacherSubjects(true);
    } catch (err) {
      console.error('Failed to fetch teacher subjects:', err);
      showNotification(
        err.response?.data?.message || 'Failed to fetch teacher subjects',
        'error',
      );
    } finally {
      setTeacherSubjectsLoading(false);
    }
  };

  const handleCreateCourse = async (data) => {
    try {
      setCoursesLoading(true);
      // Attach teacher name when teacherId is provided
      const payload = { ...data };
      if (data.teacherId) {
        const teacher = users.find((u) => u.id === data.teacherId);
        payload.teacher = teacher ? teacher.name : '';
      }

      const response = await adminAPI.createCourse(payload);

      if (response.data.success) {
        setShowCourseForm(false);
        setIsEditMode(false);
        resetCourseForm();
        fetchCourses();
        showNotification('Course created successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to create course:', err);
      showNotification(
        err.response?.data?.message || 'Failed to create course',
        'error',
      );
    } finally {
      setCoursesLoading(false);
    }
  };

  const handleUpdateCourse = async (data) => {
    try {
      setCoursesLoading(true);
      const payload = { ...data };
      if (data.teacherId) {
        const teacher = users.find((u) => u.id === data.teacherId);
        payload.teacher = teacher ? teacher.name : '';
      }

      const response = await adminAPI.updateCourse(selectedCourse._id, payload);

      if (response.data.success) {
        setShowCourseForm(false);
        setIsEditMode(false);
        setSelectedCourse(null);
        resetCourseForm();
        fetchCourses();
        showNotification('Course updated successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to update course:', err);
      showNotification(
        err.response?.data?.message || 'Failed to update course',
        'error',
      );
    } finally {
      setCoursesLoading(false);
    }
  };

  const confirmDeleteCourse = (courseId) => {
    setCourseToDelete(courseId);
    setShowDeleteCourseModal(true);
  };

  const handleDeleteCourse = async () => {
    if (!courseToDelete) return;

    try {
      setCoursesLoading(true);
      setShowDeleteCourseModal(false);
      const response = await adminAPI.deleteCourse(courseToDelete);

      if (response.data.success) {
        setShowCourseDetails(false);
        setSelectedCourse(null);
        setCourseToDelete(null);
        fetchCourses();
        showNotification('Course deleted successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to delete course:', err);
      showNotification(
        err.response?.data?.message || 'Failed to delete course',
        'error',
      );
    } finally {
      setCoursesLoading(false);
    }
  };

  const handleEditCourse = (course) => {
    setSelectedCourse(course);
    setIsEditMode(true);
    setCourseValue('name', course.name);
    setCourseValue('code', course.code);
    setCourseValue('description', course.description || '');
    setCourseValue('teacher', course.teacher || '');
    setCourseValue('teacherId', course.teacherId || '');
    setCourseValue('credits', course.credits);
    setCourseValue('grade', course.grade);
    setCourseValue('status', course.status);
    setShowCourseForm(true);
  };

  const handleViewCourseDetails = (course) => {
    setSelectedCourse(course);
    setShowCourseDetails(true);
  };

  // Filter courses
  useEffect(() => {
    let result = courses;

    // Filter by status
    if (courseStatusFilter !== 'all') {
      result = result.filter((c) => c.status === courseStatusFilter);
    }

    // Search by name or code
    if (courseSearchQuery.trim()) {
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(courseSearchQuery.toLowerCase()) ||
          c.code.toLowerCase().includes(courseSearchQuery.toLowerCase()) ||
          (c.teacher &&
            c.teacher.toLowerCase().includes(courseSearchQuery.toLowerCase())),
      );
    }

    setFilteredCourses(result);
    // Reset to first page when filters change
    setCurrentCoursePage(1);
  }, [courseSearchQuery, courseStatusFilter, courses]);

  useEffect(() => {
    fetchCourses();
  }, []);

  return {
    courses,
    filteredCourses,
    showCourseForm,
    setShowCourseForm,
    selectedCourse,
    setSelectedCourse,
    showCourseDetails,
    setShowCourseDetails,
    showDeleteCourseModal,
    setShowDeleteCourseModal,
    courseToDelete,
    setCourseToDelete,
    courseSearchQuery,
    setCourseSearchQuery,
    courseStatusFilter,
    setCourseStatusFilter,
    coursesLoading,
    coursesError,
    isEditMode,
    setIsEditMode,
    currentCoursePage,
    setCurrentCoursePage,
    coursesPerPage,
    showTeacherSubjects,
    setShowTeacherSubjects,
    teacherSubjectsData,
    setTeacherSubjectsData,
    teacherSubjectsLoading,
    registerCourse,
    handleCourseFormSubmit,
    resetCourseForm,
    setCourseValue,
    courseErrors,
    fetchCourses,
    fetchTeacherSubjects,
    handleCreateCourse,
    handleUpdateCourse,
    confirmDeleteCourse,
    handleDeleteCourse,
    handleEditCourse,
    handleViewCourseDetails,
  };
}
