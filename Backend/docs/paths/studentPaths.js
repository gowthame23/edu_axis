import {
  operation,
  jsonBody,
  multipartBody,
  idParam,
} from '../swaggerHelpers.js';

export const studentPaths = {
  '/api/student/dashboard': {
    get: operation({ summary: 'Get student dashboard', tag: 'Student' }),
  },
  '/api/student/courses': {
    get: operation({ summary: 'Get student courses', tag: 'Student' }),
  },
  '/api/student/courses/{id}': {
    get: operation({
      summary: 'Get course details',
      tag: 'Student',
      parameters: [idParam('id', 'Course id')],
    }),
  },
  '/api/student/grades': {
    get: operation({ summary: 'Get grades', tag: 'Student' }),
  },
  '/api/student/attendance': {
    get: operation({ summary: 'Get attendance', tag: 'Student' }),
  },
  '/api/student/assignments': {
    get: operation({ summary: 'Get assignments', tag: 'Student' }),
  },
  '/api/student/assignments/submit': {
    post: operation({
      summary: 'Submit assignment with optional attachments',
      tag: 'Student',
      requestBody: multipartBody({
        type: 'object',
        required: ['assignmentId'],
        properties: {
          assignmentId: { type: 'string' },
          notes: { type: 'string' },
          files: {
            type: 'array',
            items: { type: 'string', format: 'binary' },
          },
        },
      }),
    }),
  },
  '/api/student/assignments/{assignmentId}/submission': {
    get: operation({
      summary: 'Get current submission details',
      tag: 'Student',
      parameters: [idParam('assignmentId')],
    }),
  },
  '/api/student/timetable': {
    get: operation({ summary: 'Get timetable', tag: 'Student' }),
  },
  '/api/student/schedule': {
    get: operation({ summary: 'Get weekly schedule', tag: 'Student' }),
  },
  '/api/student/announcements': {
    get: operation({ summary: 'Get announcements', tag: 'Student' }),
    delete: operation({ summary: 'Clear all announcements', tag: 'Student' }),
  },
  '/api/student/announcements/{id}/read': {
    patch: operation({
      summary: 'Mark announcement as read',
      tag: 'Student',
      parameters: [idParam('id', 'Announcement id')],
    }),
  },
  '/api/student/announcements/{id}': {
    delete: operation({
      summary: 'Hide single announcement',
      tag: 'Student',
      parameters: [idParam('id', 'Announcement id')],
    }),
  },
  '/api/student/fees': {
    get: operation({ summary: 'Get fee records', tag: 'Student' }),
  },
  '/api/student/payment': {
    post: operation({
      summary: 'Create payment request',
      tag: 'Student',
      requestBody: jsonBody({
        type: 'object',
        required: ['feeId', 'amount'],
        properties: {
          feeId: { type: 'string' },
          amount: { type: 'number', example: 2500 },
          method: { type: 'string', example: 'card' },
        },
      }),
    }),
  },
  '/api/student/payment/razorpay/order': {
    post: operation({
      summary: 'Create Razorpay order for student fee payment',
      tag: 'Student',
      requestBody: jsonBody({
        type: 'object',
        required: ['feeId', 'amount'],
        properties: {
          feeId: { type: 'string' },
          amount: { type: 'number', example: 2500 },
          paymentMethod: { type: 'string', example: 'Online Payment' },
          remarks: { type: 'string' },
        },
      }),
    }),
  },
  '/api/student/payment/razorpay/verify': {
    post: operation({
      summary: 'Verify Razorpay payment for student fee',
      tag: 'Student',
      requestBody: jsonBody({
        type: 'object',
        required: [
          'paymentId',
          'razorpayOrderId',
          'razorpayPaymentId',
          'razorpaySignature',
        ],
        properties: {
          paymentId: { type: 'string' },
          razorpayOrderId: { type: 'string' },
          razorpayPaymentId: { type: 'string' },
          razorpaySignature: { type: 'string' },
        },
      }),
    }),
  },
  '/api/student/receipt/{paymentId}': {
    get: operation({
      summary: 'Download payment receipt',
      tag: 'Student',
      parameters: [idParam('paymentId')],
    }),
  },
  '/api/student/library': {
    get: operation({ summary: 'Get library resources', tag: 'Student' }),
  },
  '/api/student/leave-requests': {
    post: operation({
      summary: 'Create leave request',
      tag: 'Student',
      requestBody: jsonBody({
        type: 'object',
        required: ['startDate', 'endDate', 'reason'],
        properties: {
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          reason: { type: 'string' },
        },
      }),
    }),
    get: operation({ summary: 'List own leave requests', tag: 'Student' }),
  },
  '/api/student/teachers': {
    get: operation({
      summary: 'Get teachers list for messaging',
      tag: 'Student',
    }),
  },
  '/api/student/study-materials': {
    get: operation({ summary: 'Get study materials', tag: 'Student' }),
  },
  '/api/student/analytics/performance/{studentId}': {
    get: operation({
      summary: 'Get student performance analytics',
      tag: 'Student',
      parameters: [idParam('studentId')],
    }),
  },
  '/api/student/analytics/trend/{studentId}': {
    get: operation({
      summary: 'Get student performance trend',
      tag: 'Student',
      parameters: [idParam('studentId')],
    }),
  },
  '/api/student/analytics/breakdown/{studentId}': {
    get: operation({
      summary: 'Get grade breakdown',
      tag: 'Student',
      parameters: [idParam('studentId')],
    }),
  },
};
