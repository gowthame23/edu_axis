import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { adminAPI } from '../../services/api';
import { userSchema } from '../../components/adminComp/adminSchemas';

export function useAdminUsersAndLeaves({ locationPathname, showNotification }) {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showDeleteUserModal, setShowDeleteUserModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [currentUserPage, setCurrentUserPage] = useState(1);
  const usersPerPage = 10;

  // User form with React Hook Form
  const {
    register: registerUser,
    handleSubmit: handleUserFormSubmit,
    watch: watchUser,
    setValue: setUserValue,
    reset: resetUserForm,
    formState: { errors: userErrors },
  } = useForm({
    resolver: yupResolver(userSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      role: 'student',
      phone: '',
      dateOfBirth: '',
      grade: '',
      section: '',
    },
  });

  const currentUserRole = watchUser('role');

  const [isEditUserMode, setIsEditUserMode] = useState(false);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveRequestsLoading, setLeaveRequestsLoading] = useState(false);
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('all');
  const [leaveRoleFilter, setLeaveRoleFilter] = useState('all');
  const [leaveSearchQuery, setLeaveSearchQuery] = useState('');
  const [leaveCurrentPage, setLeaveCurrentPage] = useState(1);
  const leaveRequestsPerPage = 5;
  const [processingLeaveIds, setProcessingLeaveIds] = useState({});
  const [leaveRejectionReason, setLeaveRejectionReason] = useState({});
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedLeaveForReject, setSelectedLeaveForReject] = useState(null);

  // Fetch users function (defined here so handleCreateUser can use it)
  const fetchUsers = async () => {
    setUsersLoading(true);
    setUsersError('');
    try {
      const res = await adminAPI.getUsers();
      // Expecting res.data to be either { users: [...] } or [...]
      const raw = Array.isArray(res.data) ? res.data : res.data?.users || [];
      // Normalize to UI shape
      const normalized = raw.map((u) => ({
        id: u._id || u.id,
        name: u.name || `${u.firstName || ''} ${u.lastName || ''}`.trim(),
        email: u.email,
        role: (u.role || u.type || 'student').toLowerCase(),
        phone: u.phone || u.mobile || 'N/A',
        status: (u.status || 'active').toLowerCase(),
        dateOfBirth: u.dateOfBirth || u.dob || '—',
        enrollmentDate: u.enrollmentDate || u.joinedAt || u.createdAt || '—',
        joinDate: u.joinDate || u.hiredAt || u.createdAt || '—',
        grade: u.grade || u.classLevel || undefined,
        subject: u.subject || u.department || undefined,
        address: u.address || '—',
      }));
      setUsers(normalized);
      setFilteredUsers(normalized);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setUsersError(
        err.response?.data?.message || err.message || 'Failed to fetch users',
      );
    } finally {
      setUsersLoading(false);
    }
  };

  // Fetch users from API on mount
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchLeaveRequests = async () => {
    setLeaveRequestsLoading(true);
    try {
      const res = await adminAPI.getLeaveRequests({ status: 'all' });
      if (res.data.success) {
        setLeaveRequests(res.data.leaveRequests || []);
      }
    } catch (err) {
      console.error('Failed to fetch leave requests:', err);
      showNotification('Failed to load leave requests', 'error');
    } finally {
      setLeaveRequestsLoading(false);
    }
  };

  useEffect(() => {
    if (locationPathname === '/administrator/leave') {
      fetchLeaveRequests();
    }
  }, [locationPathname]);

  // Reset pagination when filter or search changes
  useEffect(() => {
    setLeaveCurrentPage(1);
  }, [leaveStatusFilter, leaveRoleFilter, leaveSearchQuery]);

  // Handle leave decision
  const handleLeaveDecision = async (id, action, remarks) => {
    try {
      setProcessingLeaveIds((prev) => ({ ...prev, [id]: true }));
      const res = await adminAPI.decideLeaveRequest(id, action, remarks);
      if (res.data.success) {
        showNotification(`Leave ${action}d successfully`, 'success');
        const updated = res.data.leaveRequest;
        setLeaveRequests((prev) => {
          if (!updated || !updated._id) return prev;
          if (
            leaveStatusFilter !== 'all' &&
            leaveStatusFilter !== updated.status
          ) {
            return prev.filter((r) => r._id !== id);
          }
          return prev.map((r) => {
            if (r._id === id) {
              // Merge updated data while preserving requesterId if it exists
              return {
                ...r,
                ...updated,
                requesterId: updated.requesterId || r.requesterId,
              };
            }
            return r;
          });
        });
      }
    } catch (err) {
      console.error('Failed to decide leave request:', err);
      showNotification(
        err.response?.data?.message || 'Failed to process request',
        'error',
      );
    } finally {
      setProcessingLeaveIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  // Filter and search users
  useEffect(() => {
    let result = users;

    // Filter by role
    if (roleFilter !== 'all') {
      result = result.filter((u) => u.role === roleFilter);
    }

    // Search by name or email
    if (searchQuery.trim()) {
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          u.email.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }

    setFilteredUsers(result);
    // Reset to first page when filters change
    setCurrentUserPage(1);
  }, [searchQuery, roleFilter, users]);

  const handleViewDetails = (user) => {
    setSelectedUser(user);
    setShowUserDetails(true);
  };

  const handleCreateUser = async (data) => {
    try {
      setUsersLoading(true);

      // Convert DD-MM-YYYY to YYYY-MM-DD for backend
      const dateOfBirthFormatted = data.dateOfBirth
        ? data.dateOfBirth.split('-').reverse().join('-')
        : undefined;

      // Build user data based on role
      const userData = {
        name: data.name,
        email: data.email,
        role: data.role,
        phone: data.phone,
        dateOfBirth: dateOfBirthFormatted,
      };

      // Only include password if provided (for create or optional update)
      if (data.password) {
        userData.password = data.password;
      }

      // Only include grade and section for students
      if (data.role === 'student') {
        userData.grade = data.grade || undefined;
        userData.section = data.section || undefined;
      }

      let response;
      if (isEditUserMode && selectedUser) {
        response = await adminAPI.updateUser(selectedUser.id, userData);
      } else {
        response = await adminAPI.createUser(userData);
      }

      if (response.data.success) {
        setShowUserForm(false);
        setIsEditUserMode(false);
        setSelectedUser(null);
        resetUserForm();
        fetchUsers();
        showNotification(
          isEditUserMode
            ? 'User updated successfully!'
            : 'User created successfully!',
          'success',
        );
      }
    } catch (err) {
      console.error(
        isEditUserMode ? 'Failed to update user:' : 'Failed to create user:',
        err,
      );
      showNotification(
        err.response?.data?.message ||
          (isEditUserMode ? 'Failed to update user' : 'Failed to create user'),
        'error',
      );
    } finally {
      setUsersLoading(false);
    }
  };

  const confirmDeleteUser = (userId) => {
    setUserToDelete(userId);
    setShowDeleteUserModal(true);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      setUsersLoading(true);
      setShowDeleteUserModal(false);
      const response = await adminAPI.deleteUser(userToDelete);

      if (response.data.success) {
        setShowUserDetails(false);
        setSelectedUser(null);
        setUserToDelete(null);
        fetchUsers();
        showNotification('User deleted successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to delete user:', err);
      showNotification(
        err.response?.data?.message || 'Failed to delete user',
        'error',
      );
    } finally {
      setUsersLoading(false);
    }
  };

  return {
    users,
    filteredUsers,
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    selectedUser,
    setSelectedUser,
    showUserDetails,
    setShowUserDetails,
    showUserForm,
    setShowUserForm,
    showDeleteUserModal,
    setShowDeleteUserModal,
    userToDelete,
    setUserToDelete,
    usersLoading,
    usersError,
    currentUserPage,
    setCurrentUserPage,
    usersPerPage,
    registerUser,
    handleUserFormSubmit,
    resetUserForm,
    setUserValue,
    userErrors,
    currentUserRole,
    isEditUserMode,
    setIsEditUserMode,
    leaveRequests,
    leaveRequestsLoading,
    leaveStatusFilter,
    setLeaveStatusFilter,
    leaveRoleFilter,
    setLeaveRoleFilter,
    leaveSearchQuery,
    setLeaveSearchQuery,
    leaveCurrentPage,
    setLeaveCurrentPage,
    leaveRequestsPerPage,
    processingLeaveIds,
    leaveRejectionReason,
    setLeaveRejectionReason,
    showRejectModal,
    setShowRejectModal,
    selectedLeaveForReject,
    setSelectedLeaveForReject,
    fetchUsers,
    fetchLeaveRequests,
    handleLeaveDecision,
    handleViewDetails,
    handleCreateUser,
    confirmDeleteUser,
    handleDeleteUser,
  };
}
