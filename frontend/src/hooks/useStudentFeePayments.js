import { useState, useEffect } from 'react';
import { studentAPI } from '../services/api';

export function useStudentFeePayments({ user, pathname, showNotification }) {
  const [fees, setFees] = useState([]);
  const [payments, setPayments] = useState([]);
  const [feeSummary, setFeeSummary] = useState({
    totalFees: 0,
    totalPaid: 0,
    pending: 0,
    lateFees: 0,
    totalDue: 0,
  });
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [selectedFee, setSelectedFee] = useState(null);
  const [paymentFormData, setPaymentFormData] = useState({
    paymentMethod: 'Cash',
    transactionId: '',
    remarks: '',
  });
  const [feesLoading, setFeesLoading] = useState(false);

  const fetchFeeData = async () => {
    try {
      setFeesLoading(true);
      const response = await studentAPI.getFees();

      if (response.data.success) {
        setFees(response.data.fees || []);
        setPayments(response.data.payments || []);
        setFeeSummary(
          response.data.summary || {
            totalFees: 0,
            totalPaid: 0,
            pending: 0,
            lateFees: 0,
            totalDue: 0,
          },
        );
      }
    } catch (error) {
      console.error('Error fetching fee data:', error);
    } finally {
      setFeesLoading(false);
    }
  };

  const ensureRazorpayLoaded = () => {
    if (window.Razorpay) {
      return Promise.resolve(true);
    }

    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();

    if (!selectedFee) return;

    try {
      setFeesLoading(true);

      const razorpayReady = await ensureRazorpayLoaded();
      if (!razorpayReady) {
        showNotification(
          'Unable to load Razorpay checkout. Please try again.',
          'error',
        );
        return;
      }

      const paymentData = {
        feeId: selectedFee._id,
        amount: selectedFee.amount,
        paymentMethod: 'Online Payment',
        remarks: paymentFormData.remarks,
      };

      const response = await studentAPI.createFeeRazorpayOrder(paymentData);

      if (response.data.success) {
        const options = {
          key: response.data.key,
          amount: response.data.amount,
          currency: response.data.currency,
          name: 'EduAxis',
          description: selectedFee.title || 'Fee Payment',
          order_id: response.data.orderId,
          prefill: {
            name: user?.name || response.data.studentName,
            email: user?.email || response.data.studentEmail,
            contact: user?.phone || '',
          },
          theme: {
            color: '#dc2626',
          },
          handler: async (rzpResponse) => {
            try {
              const verifyResponse = await studentAPI.verifyFeeRazorpayPayment({
                paymentId: response.data.paymentId,
                razorpayOrderId: rzpResponse.razorpay_order_id,
                razorpayPaymentId: rzpResponse.razorpay_payment_id,
                razorpaySignature: rzpResponse.razorpay_signature,
              });

              if (verifyResponse.data.success) {
                showNotification('Payment successful and verified!', 'success');
                setShowPaymentForm(false);
                setSelectedFee(null);
                setPaymentFormData({
                  paymentMethod: 'Cash',
                  transactionId: '',
                  remarks: '',
                });
                fetchFeeData();
              }
            } catch (verifyError) {
              console.error('Error verifying payment:', verifyError);
              showNotification(
                verifyError.response?.data?.message ||
                  'Payment verification failed',
                'error',
              );
            }
          },
        };

        const razorpayCheckout = new window.Razorpay(options);
        razorpayCheckout.on('payment.failed', () => {
          showNotification('Payment failed. Please try again.', 'error');
        });
        razorpayCheckout.open();
      }
    } catch (error) {
      console.error('Error submitting payment:', error);
      showNotification(
        error.response?.data?.message || 'Failed to submit payment',
        'error',
      );
    } finally {
      setFeesLoading(false);
    }
  };

  const handleDownloadReceipt = async (paymentId) => {
    try {
      const response = await studentAPI.downloadReceipt(paymentId);

      if (response.data.success) {
        const receipt = response.data.receipt;
        // For now, show receipt details in alert (later we'll generate PDF)
        alert(
          `Receipt: ${receipt.receiptNumber}\nAmount: ₹${receipt.amount}\nDate: ${new Date(receipt.paymentDate).toLocaleDateString()}`,
        );
      }
    } catch (error) {
      console.error('Error downloading receipt:', error);
      alert('Failed to download receipt');
    }
  };

  useEffect(() => {
    if (user && pathname === '/student/fees') {
      fetchFeeData();
    }
  }, [user, pathname]);

  return {
    fees,
    payments,
    feeSummary,
    showPaymentForm,
    setShowPaymentForm,
    selectedFee,
    setSelectedFee,
    paymentFormData,
    setPaymentFormData,
    feesLoading,
    handlePaymentSubmit,
    handleDownloadReceipt,
  };
}
