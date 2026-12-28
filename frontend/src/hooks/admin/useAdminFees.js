import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { adminAPI } from '../../services/api';
import { feeSchema } from '../../components/adminComp/adminSchemas';

export function useAdminFees({ locationPathname, showNotification }) {
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [filteredPayments, setFilteredPayments] = useState([]);
  const [showFeeForm, setShowFeeForm] = useState(false);
  const [showDeleteFeeModal, setShowDeleteFeeModal] = useState(false);
  const [feeToDelete, setFeeToDelete] = useState(null);
  const [paymentSearchQuery, setPaymentSearchQuery] = useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [feesLoading, setFeesLoading] = useState(false);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentStats, setPaymentStats] = useState({
    total: 0,
    completed: 0,
    totalAmount: 0,
  });
  const [currentFeePage, setCurrentFeePage] = useState(1);
  const [currentPaymentPage, setCurrentPaymentPage] = useState(1);
  const feesPerPage = 6;
  const paymentsPerPage = 10;

  const {
    register: registerFee,
    handleSubmit: handleFeeFormSubmit,
    watch: watchFee,
    setValue: setFeeValue,
    reset: resetFeeForm,
    formState: { errors: feeErrors },
  } = useForm({
    resolver: yupResolver(feeSchema),
    defaultValues: {
      title: '',
      amount: '',
      description: '',
      dueDate: '',
      semester: 'Annual',
      appliesTo: 'all',
      grades: [],
    },
  });

  const feeAppliesTo = watchFee('appliesTo');
  const feeGrades = watchFee('grades');

  useEffect(() => {
    if (locationPathname === '/administrator/fees') {
      fetchFees();
      fetchPayments();
    }
  }, [locationPathname]);

  useEffect(() => {
    let result = payments;

    // Filter by payment method
    if (paymentMethodFilter !== 'all') {
      result = result.filter((p) => p.paymentMethod === paymentMethodFilter);
    }

    // Filter by status
    if (paymentStatusFilter !== 'all') {
      result = result.filter((p) => p.status === paymentStatusFilter);
    }

    // Search by student name or email
    if (paymentSearchQuery.trim()) {
      result = result.filter(
        (p) =>
          p.studentName
            .toLowerCase()
            .includes(paymentSearchQuery.toLowerCase()) ||
          p.studentEmail
            .toLowerCase()
            .includes(paymentSearchQuery.toLowerCase()),
      );
    }

    setFilteredPayments(result);
    // Reset to first page when filters change
    setCurrentPaymentPage(1);
  }, [paymentSearchQuery, paymentMethodFilter, paymentStatusFilter, payments]);

  // Fetch functions
  const fetchFees = async () => {
    setFeesLoading(true);
    try {
      const res = await adminAPI.getFees();
      setFees(res.data?.fees || []);
    } catch (err) {
      console.error('Failed to fetch fees:', err);
    } finally {
      setFeesLoading(false);
    }
  };

  const fetchPayments = async () => {
    setPaymentsLoading(true);
    try {
      const res = await adminAPI.getPayments({});
      setPayments(res.data?.payments || []);
      setFilteredPayments(res.data?.payments || []);
      setPaymentStats(
        res.data?.stats || { total: 0, completed: 0, totalAmount: 0 },
      );
    } catch (err) {
      console.error('Failed to fetch payments:', err);
    } finally {
      setPaymentsLoading(false);
    }
  };

  const handleCreateFee = async (data) => {
    try {
      const res = await adminAPI.createFee(data);
      if (res.data.success) {
        setShowFeeForm(false);
        resetFeeForm();
        fetchFees();
        showNotification('Fee created successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to create fee:', err);
      showNotification(
        err.response?.data?.message || 'Failed to create fee',
        'error',
      );
    }
  };

  const confirmDeleteFee = (feeId) => {
    setFeeToDelete(feeId);
    setShowDeleteFeeModal(true);
  };

  const handleDeleteFee = async () => {
    if (!feeToDelete) return;

    try {
      setShowDeleteFeeModal(false);
      const res = await adminAPI.deleteFee(feeToDelete);
      if (res.data.success) {
        setFeeToDelete(null);
        fetchFees();
        showNotification('Fee deleted successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to delete fee:', err);
      showNotification(
        err.response?.data?.message || 'Failed to delete fee',
        'error',
      );
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  return {
    fees,
    payments,
    filteredPayments,
    showFeeForm,
    setShowFeeForm,
    showDeleteFeeModal,
    setShowDeleteFeeModal,
    feeToDelete,
    setFeeToDelete,
    paymentSearchQuery,
    setPaymentSearchQuery,
    paymentMethodFilter,
    setPaymentMethodFilter,
    paymentStatusFilter,
    setPaymentStatusFilter,
    feesLoading,
    paymentsLoading,
    paymentStats,
    currentFeePage,
    setCurrentFeePage,
    currentPaymentPage,
    setCurrentPaymentPage,
    feesPerPage,
    paymentsPerPage,
    registerFee,
    handleFeeFormSubmit,
    setFeeValue,
    resetFeeForm,
    feeErrors,
    feeAppliesTo,
    feeGrades,
    fetchFees,
    fetchPayments,
    handleCreateFee,
    confirmDeleteFee,
    handleDeleteFee,
  };
}
