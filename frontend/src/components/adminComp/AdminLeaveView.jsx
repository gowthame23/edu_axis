import {
  Users,
  Calendar,
  ClipboardList,
  Search,
  Filter,
  Mail,
} from 'lucide-react';

export default function AdminLeaveView({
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
  handleLeaveDecision,
  setSelectedLeaveForReject,
  setShowRejectModal,
  setLeaveRejectionReason,
}) {
  const pendingCount = leaveRequests.filter(
    (req) => req.status === 'pending',
  ).length;
  const approvedCount = leaveRequests.filter(
    (req) => req.status === 'approved',
  ).length;
  const rejectedCount = leaveRequests.filter(
    (req) => req.status === 'rejected',
  ).length;
  const totalCount = leaveRequests.length;

  // Filter by status, role, and search
  const filteredLeaveRequests = leaveRequests.filter((req) => {
    const matchesStatus =
      leaveStatusFilter === 'all' || req.status === leaveStatusFilter;
    const matchesRole =
      leaveRoleFilter === 'all' || req.requesterRole === leaveRoleFilter;
    const matchesSearch =
      !leaveSearchQuery ||
      req.requesterId?.name
        ?.toLowerCase()
        .includes(leaveSearchQuery.toLowerCase()) ||
      req.requesterId?.email
        ?.toLowerCase()
        .includes(leaveSearchQuery.toLowerCase()) ||
      req.type?.toLowerCase().includes(leaveSearchQuery.toLowerCase());
    return matchesStatus && matchesRole && matchesSearch;
  });

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-900 mb-6">Leave Requests</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div
          onClick={() => setLeaveStatusFilter('all')}
          className={`bg-white rounded-lg shadow-md p-4 border-2 cursor-pointer transition-all hover:shadow-lg ${
            leaveStatusFilter === 'all'
              ? 'border-violet-500 ring-2 ring-violet-200'
              : 'border-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600">
                Total Requests
              </p>
              <p className="text-2xl font-bold text-violet-600 mt-1">
                {totalCount}
              </p>
            </div>
            <ClipboardList className="w-10 h-10 text-violet-500 opacity-20" />
          </div>
        </div>

        <div
          onClick={() => setLeaveStatusFilter('pending')}
          className={`bg-white rounded-lg shadow-md p-4 border-2 cursor-pointer transition-all hover:shadow-lg ${
            leaveStatusFilter === 'pending'
              ? 'border-yellow-500 ring-2 ring-yellow-200'
              : 'border-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600 mt-1">
                {pendingCount}
              </p>
            </div>
            <Calendar className="w-10 h-10 text-yellow-500 opacity-20" />
          </div>
        </div>

        <div
          onClick={() => setLeaveStatusFilter('approved')}
          className={`bg-white rounded-lg shadow-md p-4 border-2 cursor-pointer transition-all hover:shadow-lg ${
            leaveStatusFilter === 'approved'
              ? 'border-green-500 ring-2 ring-green-200'
              : 'border-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600">Approved</p>
              <p className="text-2xl font-bold text-green-600 mt-1">
                {approvedCount}
              </p>
            </div>
            <Calendar className="w-10 h-10 text-green-500 opacity-20" />
          </div>
        </div>

        <div
          onClick={() => setLeaveStatusFilter('rejected')}
          className={`bg-white rounded-lg shadow-md p-4 border-2 cursor-pointer transition-all hover:shadow-lg ${
            leaveStatusFilter === 'rejected'
              ? 'border-red-500 ring-2 ring-red-200'
              : 'border-slate-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600">Rejected</p>
              <p className="text-2xl font-bold text-red-600 mt-1">
                {rejectedCount}
              </p>
            </div>
            <Calendar className="w-10 h-10 text-red-500 opacity-20" />
          </div>
        </div>
      </div>

      {/* Search and Role Filter */}
      <div className="mb-6 bg-white rounded-xl shadow-md p-4 border border-slate-100">
        <div className="flex gap-4 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              value={leaveSearchQuery}
              onChange={(e) => setLeaveSearchQuery(e.target.value)}
              placeholder="Search by name, email, or leave type..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-slate-600" />
            <select
              value={leaveRoleFilter}
              onChange={(e) => setLeaveRoleFilter(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent bg-white"
            >
              <option value="all">All Users</option>
              <option value="teacher">Teachers</option>
              <option value="student">Students</option>
            </select>
          </div>
        </div>
      </div>

      {leaveRequestsLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600"></div>
          <p className="text-slate-600 mt-4">Loading leave requests...</p>
        </div>
      ) : filteredLeaveRequests.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center border border-slate-100">
          <Mail className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-600 text-lg">
            {leaveSearchQuery
              ? 'No leave requests match your search'
              : 'No leave requests found'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4">
            {filteredLeaveRequests
              .slice(
                (leaveCurrentPage - 1) * leaveRequestsPerPage,
                leaveCurrentPage * leaveRequestsPerPage,
              )
              .map((req) => (
                <div
                  key={req._id}
                  className="bg-white rounded-lg shadow-md p-4 border border-slate-100"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {req.requesterId?.name || 'Unknown'}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {req.requesterId?.email} •{' '}
                        {req.requesterRole === 'teacher'
                          ? 'Teacher'
                          : `Grade ${req.requesterId?.grade}${req.requesterId?.section ? ` - ${req.requesterId?.section}` : ''}`}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-1 text-xs font-bold rounded-full ${
                        req.status === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : req.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {req.status.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                    <div>
                      <span className="font-medium text-slate-700">Type:</span>{' '}
                      <span className="capitalize">{req.type}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="font-medium text-slate-700">
                        Period:
                      </span>{' '}
                      {new Date(req.startDate).toLocaleDateString()} to{' '}
                      {new Date(req.endDate).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="mb-3 p-2 bg-slate-50 rounded">
                    <p className="text-xs font-medium text-slate-700 mb-1">
                      Reason:
                    </p>
                    <p className="text-xs text-slate-700">{req.reason}</p>
                  </div>
                  {req.reviewRemarks && (
                    <div
                      className={`mb-3 p-3 rounded border-l-4 ${
                        req.status === 'rejected'
                          ? 'bg-red-50 border-red-500'
                          : 'bg-violet-50 border-violet-500'
                      }`}
                    >
                      <p
                        className={`text-xs font-medium mb-1 ${
                          req.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-violet-700'
                        }`}
                      >
                        {req.status === 'rejected'
                          ? 'Rejection Reason:'
                          : 'Administrator Remarks:'}
                      </p>
                      <p
                        className={`text-xs ${
                          req.status === 'rejected'
                            ? 'text-red-600'
                            : 'text-violet-600'
                        }`}
                      >
                        {req.reviewRemarks}
                      </p>
                    </div>
                  )}
                  <div className="text-xs text-slate-500 mb-2">
                    Submitted: {new Date(req.createdAt).toLocaleString()}
                  </div>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          handleLeaveDecision(req._id, 'approve', '')
                        }
                        disabled={!!processingLeaveIds[req._id]}
                        className={`flex-1 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium text-white ${
                          processingLeaveIds[req._id]
                            ? 'bg-green-400 cursor-not-allowed'
                            : 'bg-green-600 hover:bg-green-700'
                        }`}
                      >
                        {processingLeaveIds[req._id]
                          ? 'Processing...'
                          : 'Approve'}
                      </button>
                      <button
                        onClick={() => {
                          setSelectedLeaveForReject(req);
                          setShowRejectModal(true);
                          setLeaveRejectionReason({ [req._id]: '' });
                        }}
                        disabled={!!processingLeaveIds[req._id]}
                        className={`flex-1 px-3 py-1.5 rounded-lg transition-colors text-sm font-medium text-white ${
                          processingLeaveIds[req._id]
                            ? 'bg-red-400 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-red-700'
                        }`}
                      >
                        {processingLeaveIds[req._id]
                          ? 'Processing...'
                          : 'Reject'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
          </div>

          {/* Pagination Controls */}
          {filteredLeaveRequests.length > leaveRequestsPerPage && (
            <div className="mt-6 flex items-center justify-between bg-white rounded-lg shadow-md p-4 border border-slate-100">
              <div className="text-sm text-slate-600">
                Showing {(leaveCurrentPage - 1) * leaveRequestsPerPage + 1} to{' '}
                {Math.min(
                  leaveCurrentPage * leaveRequestsPerPage,
                  filteredLeaveRequests.length,
                )}{' '}
                of {filteredLeaveRequests.length} requests
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setLeaveCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={leaveCurrentPage === 1}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    leaveCurrentPage === 1
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-purple-600 text-white hover:bg-purple-700'
                  }`}
                >
                  Previous
                </button>
                <div className="flex items-center gap-1">
                  {Array.from(
                    {
                      length: Math.ceil(
                        filteredLeaveRequests.length / leaveRequestsPerPage,
                      ),
                    },
                    (_, i) => i + 1,
                  ).map((page) => (
                    <button
                      key={page}
                      onClick={() => setLeaveCurrentPage(page)}
                      className={`px-3 py-2 rounded-lg font-medium transition-colors ${
                        leaveCurrentPage === page
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() =>
                    setLeaveCurrentPage((prev) =>
                      Math.min(
                        prev + 1,
                        Math.ceil(
                          filteredLeaveRequests.length / leaveRequestsPerPage,
                        ),
                      ),
                    )
                  }
                  disabled={
                    leaveCurrentPage ===
                    Math.ceil(
                      filteredLeaveRequests.length / leaveRequestsPerPage,
                    )
                  }
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    leaveCurrentPage ===
                    Math.ceil(
                      filteredLeaveRequests.length / leaveRequestsPerPage,
                    )
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      : 'bg-purple-600 text-white hover:bg-purple-700'
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
