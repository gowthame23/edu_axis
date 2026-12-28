import { IndianRupee, Search, Filter, Trash2 } from 'lucide-react';
import AdminFeeFormModal from './AdminFeeFormModal';

export default function AdminFeesView({
  fees,
  payments,
  filteredPayments,
  paymentStats,
  feesLoading,
  paymentsLoading,
  currentFeePage,
  setCurrentFeePage,
  feesPerPage,
  currentPaymentPage,
  setCurrentPaymentPage,
  paymentsPerPage,
  paymentSearchQuery,
  setPaymentSearchQuery,
  paymentMethodFilter,
  setPaymentMethodFilter,
  paymentStatusFilter,
  setPaymentStatusFilter,
  showFeeForm,
  setShowFeeForm,
  resetFeeForm,
  handleFeeFormSubmit,
  handleCreateFee,
  registerFee,
  feeErrors,
  feeAppliesTo,
  feeGrades,
  setFeeValue,
  confirmDeleteFee,
}) {
  return (
    <div>
      {/* Fee Management Header */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Fee Management
            </h2>
            <p className="text-slate-600 mt-1">
              Set fees and track all student payments
            </p>
          </div>
          <button
            onClick={() => setShowFeeForm(true)}
            className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
          >
            <IndianRupee className="w-4 h-4" />
            <span>Set New Fee</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-green-50 p-4 rounded-lg border border-green-100">
            <p className="text-green-600 text-sm font-medium">Total Payments</p>
            <p className="text-2xl font-bold text-green-700 mt-1">
              {paymentStats.total}
            </p>
          </div>
          <div className="bg-violet-50 p-4 rounded-lg border border-violet-100">
            <p className="text-violet-600 text-sm font-medium">
              Completed Payments
            </p>
            <p className="text-2xl font-bold text-violet-700 mt-1">
              {paymentStats.completed}
            </p>
          </div>
          <div className="bg-purple-50 p-4 rounded-lg border border-purple-100">
            <p className="text-purple-600 text-sm font-medium">
              Total Amount Collected
            </p>
            <p className="text-2xl font-bold text-purple-700 mt-1">
              ₹{paymentStats.totalAmount?.toLocaleString() || 0}
            </p>
          </div>
        </div>
      </div>

      {/* Current Fees List */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h3 className="text-xl font-semibold text-slate-900 mb-4">
          Current Fees
        </h3>
        {feesLoading ? (
          <p className="text-slate-500 text-center py-8">Loading fees...</p>
        ) : fees.length > 0 ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(() => {
                const indexOfLastFee = currentFeePage * feesPerPage;
                const indexOfFirstFee = indexOfLastFee - feesPerPage;
                const currentFees = fees.slice(indexOfFirstFee, indexOfLastFee);
                return currentFees.map((fee) => (
                  <div
                    key={fee._id}
                    className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-slate-900 flex-1">
                        {fee.title}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            fee.status === 'active'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {fee.status}
                        </span>
                        <button
                          onClick={() => confirmDeleteFee(fee._id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete fee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-2xl font-bold text-purple-600 mb-2">
                      ₹{fee.amount}
                    </p>
                    <p className="text-sm text-slate-600 mb-2">
                      {fee.description}
                    </p>
                    <div className="text-xs text-slate-500 space-y-1">
                      <p>Due: {new Date(fee.dueDate).toLocaleDateString()}</p>
                      <p>Semester: {fee.semester}</p>
                      <p>
                        Scope:{' '}
                        {fee.appliesTo === 'all'
                          ? 'All students'
                          : `Grades: ${(fee.grades || []).join(', ')}`}
                      </p>
                    </div>
                  </div>
                ));
              })()}
            </div>

            {/* Fees Pagination */}
            {fees.length > feesPerPage && (
              <div className="mt-6 flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  Showing {(currentFeePage - 1) * feesPerPage + 1} to{' '}
                  {Math.min(currentFeePage * feesPerPage, fees.length)} of{' '}
                  {fees.length} fees
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() =>
                      setCurrentFeePage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentFeePage === 1}
                    className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>

                  <div className="flex items-center space-x-1">
                    {Array.from(
                      { length: Math.ceil(fees.length / feesPerPage) },
                      (_, i) => i + 1,
                    ).map((page) => (
                      <button
                        key={page}
                        onClick={() => setCurrentFeePage(page)}
                        className={`px-3 py-1 rounded-lg transition-colors ${
                          currentFeePage === page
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
                      setCurrentFeePage((prev) =>
                        Math.min(
                          prev + 1,
                          Math.ceil(fees.length / feesPerPage),
                        ),
                      )
                    }
                    disabled={
                      currentFeePage === Math.ceil(fees.length / feesPerPage)
                    }
                    className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <p className="text-slate-500 text-center py-8">
            No fees set yet. Click "Set New Fee" to create one.
          </p>
        )}
      </div>

      {/* Payment Filters */}
      <div className="bg-white rounded-xl shadow-md p-6 mb-6">
        <h3 className="text-xl font-semibold text-slate-900 mb-4">
          Payment Records
        </h3>
        <div className="flex flex-col md:flex-row gap-4 mb-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student name or email..."
              value={paymentSearchQuery}
              onChange={(e) => setPaymentSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Payment Method Filter */}
          <select
            value={paymentMethodFilter}
            onChange={(e) => setPaymentMethodFilter(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Methods</option>
            <option value="Cash">Cash</option>
            <option value="Credit Card">Credit Card</option>
            <option value="Debit Card">Debit Card</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Online Payment">Online Payment</option>
            <option value="UPI">UPI</option>
            <option value="Check">Check</option>
          </select>

          {/* Status Filter */}
          <select
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        <p className="text-sm text-slate-600 mb-4">
          Showing {filteredPayments.length} of {payments.length} payments
        </p>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                  Fee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                  Method
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-slate-600 uppercase">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paymentsLoading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-6 py-8 text-center text-slate-500"
                  >
                    Loading payments...
                  </td>
                </tr>
              ) : filteredPayments.length > 0 ? (
                (() => {
                  const indexOfLastPayment =
                    currentPaymentPage * paymentsPerPage;
                  const indexOfFirstPayment =
                    indexOfLastPayment - paymentsPerPage;
                  const currentPayments = filteredPayments.slice(
                    indexOfFirstPayment,
                    indexOfLastPayment,
                  );
                  return currentPayments.map((payment) => (
                    <tr key={payment._id} className="hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-slate-900">
                            {payment.studentName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {payment.studentEmail}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-900">
                        {payment.feeTitle}
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-purple-600">
                        ₹{payment.amount}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 text-xs bg-violet-100 text-violet-800 rounded-full">
                          {payment.paymentMethod}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {new Date(payment.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 text-xs rounded-full ${
                            payment.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : payment.status === 'pending'
                                ? 'bg-yellow-100 text-yellow-800'
                                : payment.status === 'failed'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {payment.status}
                        </span>
                      </td>
                    </tr>
                  ));
                })()
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <IndianRupee className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-slate-500">No payments found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Payments Pagination */}
        {filteredPayments.length > paymentsPerPage && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50">
            <div className="flex items-center justify-between">
              <div className="text-sm text-slate-600">
                Showing {(currentPaymentPage - 1) * paymentsPerPage + 1} to{' '}
                {Math.min(
                  currentPaymentPage * paymentsPerPage,
                  filteredPayments.length,
                )}{' '}
                of {filteredPayments.length} payments
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() =>
                    setCurrentPaymentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPaymentPage === 1}
                  className="px-3 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>

                <div className="flex items-center space-x-1">
                  {Array.from(
                    {
                      length: Math.ceil(
                        filteredPayments.length / paymentsPerPage,
                      ),
                    },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPaymentPage(page)}
                      className={`px-3 py-1 rounded-lg transition-colors ${
                        currentPaymentPage === page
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
                    setCurrentPaymentPage((prev) =>
                      Math.min(
                        prev + 1,
                        Math.ceil(filteredPayments.length / paymentsPerPage),
                      ),
                    )
                  }
                  disabled={
                    currentPaymentPage ===
                    Math.ceil(filteredPayments.length / paymentsPerPage)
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
      <AdminFeeFormModal
        showFeeForm={showFeeForm}
        setShowFeeForm={setShowFeeForm}
        resetFeeForm={resetFeeForm}
        handleFeeFormSubmit={handleFeeFormSubmit}
        handleCreateFee={handleCreateFee}
        registerFee={registerFee}
        feeErrors={feeErrors}
        feeAppliesTo={feeAppliesTo}
        feeGrades={feeGrades}
        setFeeValue={setFeeValue}
      />
    </div>
  );
}
