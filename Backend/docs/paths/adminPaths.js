import {
  operation,
  jsonBody,
  multipartBody,
  idParam,
} from '../swaggerHelpers.js';

export const adminPaths = {
  '/api/administrator/users': {
    get: operation({ summary: 'List users', tag: 'Admin' }),
    post: operation({
      summary: 'Create user',
      tag: 'Admin',
      requestBody: jsonBody({
        $ref: '#/components/schemas/CreateUserRequest',
      }),
      successCode: 201,
    }),
  },
  '/api/administrator/users/{id}': {
    put: operation({
      summary: 'Update user',
      tag: 'Admin',
      parameters: [idParam('id')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
    delete: operation({
      summary: 'Delete user',
      tag: 'Admin',
      parameters: [idParam('id')],
    }),
  },
  '/api/administrator/courses': {
    get: operation({ summary: 'List courses', tag: 'Admin' }),
    post: operation({
      summary: 'Create course',
      tag: 'Admin',
      requestBody: jsonBody({
        $ref: '#/components/schemas/CreateCourseRequest',
      }),
      successCode: 201,
    }),
  },
  '/api/administrator/courses/{id}': {
    put: operation({
      summary: 'Update course',
      tag: 'Admin',
      parameters: [idParam('id')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
    delete: operation({
      summary: 'Delete course',
      tag: 'Admin',
      parameters: [idParam('id')],
    }),
  },
  '/api/administrator/teachers/{teacherId}/subjects': {
    get: operation({
      summary: 'Get teacher subjects',
      tag: 'Admin',
      parameters: [idParam('teacherId')],
    }),
  },
  '/api/administrator/library': {
    get: operation({ summary: 'List library resources', tag: 'Admin' }),
    post: operation({
      summary: 'Create library resource',
      tag: 'Admin',
      requestBody: multipartBody({
        type: 'object',
        required: ['title', 'file'],
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          file: { type: 'string', format: 'binary' },
        },
      }),
    }),
  },
  '/api/administrator/library/{id}': {
    delete: operation({
      summary: 'Delete library resource',
      tag: 'Admin',
      parameters: [idParam('id')],
    }),
  },
  '/api/administrator/timetables': {
    get: operation({ summary: 'List timetables', tag: 'Admin' }),
    post: operation({
      summary: 'Create or update timetable file',
      tag: 'Admin',
      requestBody: multipartBody({
        type: 'object',
        required: ['file'],
        properties: {
          className: { type: 'string' },
          section: { type: 'string' },
          file: { type: 'string', format: 'binary' },
        },
      }),
    }),
  },
  '/api/administrator/timetables/{id}': {
    patch: operation({
      summary: 'Update timetable metadata',
      tag: 'Admin',
      parameters: [idParam('id')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
    delete: operation({
      summary: 'Delete timetable',
      tag: 'Admin',
      parameters: [idParam('id')],
    }),
  },
  '/api/administrator/fees': {
    get: operation({ summary: 'Get fee records', tag: 'Admin' }),
    post: operation({
      summary: 'Create fee record',
      tag: 'Admin',
      requestBody: jsonBody({
        $ref: '#/components/schemas/CreateFeeRequest',
      }),
      successCode: 201,
    }),
  },
  '/api/administrator/fees/{id}': {
    put: operation({
      summary: 'Update fee record',
      tag: 'Admin',
      parameters: [idParam('id')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
    delete: operation({
      summary: 'Delete fee record',
      tag: 'Admin',
      parameters: [idParam('id')],
    }),
  },
  '/api/administrator/payments': {
    get: operation({ summary: 'Get payments', tag: 'Admin' }),
    post: operation({
      summary: 'Create payment',
      tag: 'Admin',
      requestBody: jsonBody({
        $ref: '#/components/schemas/CreatePaymentRequest',
      }),
      successCode: 201,
    }),
  },
  '/api/administrator/payments/stats': {
    get: operation({ summary: 'Get payment stats', tag: 'Admin' }),
  },
  '/api/administrator/payments/trends': {
    get: operation({ summary: 'Get payment trends', tag: 'Admin' }),
  },
  '/api/administrator/payments/export': {
    get: operation({ summary: 'Export payments', tag: 'Admin' }),
  },
  '/api/administrator/fees/reminders': {
    post: operation({
      summary: 'Send fee reminders',
      tag: 'Admin',
      requestBody: jsonBody(
        { $ref: '#/components/schemas/SendFeeRemindersRequest' },
        false,
      ),
    }),
  },
  '/api/administrator/class/overview': {
    get: operation({ summary: 'Class overview analytics', tag: 'Admin' }),
  },
  '/api/administrator/class/students': {
    get: operation({ summary: 'Class student analytics', tag: 'Admin' }),
  },
  '/api/administrator/class/at-risk': {
    get: operation({ summary: 'At-risk students in class', tag: 'Admin' }),
  },
  '/api/administrator/class/students/{id}': {
    get: operation({
      summary: 'Get student details',
      tag: 'Admin',
      parameters: [idParam('id')],
    }),
  },
  '/api/administrator/leave-requests': {
    get: operation({ summary: 'List leave requests', tag: 'Admin' }),
  },
  '/api/administrator/leave-requests/{id}': {
    patch: operation({
      summary: 'Approve or reject leave request',
      tag: 'Admin',
      parameters: [idParam('id')],
      requestBody: jsonBody({
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['approved', 'rejected'] },
          remarks: { type: 'string' },
        },
      }),
    }),
  },
  '/api/administrator/bulk-import': {
    post: operation({
      summary: 'Bulk import CSV',
      tag: 'Admin',
      requestBody: multipartBody({
        type: 'object',
        required: ['file', 'entityType'],
        properties: {
          entityType: {
            type: 'string',
            enum: ['students', 'teachers', 'courses'],
          },
          file: { type: 'string', format: 'binary' },
        },
      }),
    }),
  },
  '/api/administrator/subscription/plans': {
    get: operation({ summary: 'Get available plans', tag: 'Admin' }),
  },
  '/api/administrator/subscription/current': {
    get: operation({ summary: 'Get current subscription', tag: 'Admin' }),
  },
  '/api/administrator/subscription/razorpay/order': {
    post: operation({
      summary: 'Create Razorpay order for subscription payment',
      tag: 'Admin',
      requestBody: jsonBody({
        type: 'object',
        required: ['newPlan'],
        properties: {
          newPlan: {
            type: 'string',
            enum: ['basic', 'premium', 'enterprise'],
          },
          billingCycle: { type: 'string', enum: ['monthly', 'annual'] },
          paymentMethod: { type: 'string', example: 'credit_card' },
        },
      }),
    }),
  },
  '/api/administrator/subscription/razorpay/verify': {
    post: operation({
      summary: 'Verify Razorpay subscription payment and activate plan',
      tag: 'Admin',
      requestBody: jsonBody({
        type: 'object',
        required: [
          'paymentId',
          'razorpayOrderId',
          'razorpayPaymentId',
          'razorpaySignature',
          'newPlan',
        ],
        properties: {
          paymentId: { type: 'string' },
          razorpayOrderId: { type: 'string' },
          razorpayPaymentId: { type: 'string' },
          razorpaySignature: { type: 'string' },
          newPlan: {
            type: 'string',
            enum: ['basic', 'premium', 'enterprise'],
          },
          billingCycle: { type: 'string', enum: ['monthly', 'annual'] },
        },
      }),
    }),
  },
  '/api/administrator/subscription/upgrade': {
    post: operation({
      summary: 'Upgrade subscription',
      tag: 'Admin',
      requestBody: jsonBody({
        type: 'object',
        required: ['planId'],
        properties: {
          planId: { type: 'string' },
          billingCycle: { type: 'string', enum: ['monthly', 'yearly'] },
        },
      }),
    }),
  },

  '/api/superadmin/dashboard': {
    get: operation({
      summary: 'Get super admin dashboard',
      tag: 'SuperAdmin',
    }),
  },
  '/api/superadmin/statistics': {
    get: operation({ summary: 'Get platform statistics', tag: 'SuperAdmin' }),
  },
  '/api/superadmin/settings/pricing-plans': {
    get: operation({
      summary: 'Get pricing plan settings',
      tag: 'SuperAdmin',
    }),
  },
  '/api/superadmin/settings/pricing-plans/publish': {
    post: operation({
      summary: 'Publish pricing plan settings',
      tag: 'SuperAdmin',
      requestBody: jsonBody({
        type: 'object',
        required: ['plans'],
        properties: {
          plans: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                price: { type: 'number' },
                features: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
      }),
    }),
  },
  '/api/superadmin/analytics/subscriptions': {
    get: operation({
      summary: 'Get subscription analytics',
      tag: 'SuperAdmin',
    }),
  },
  '/api/superadmin/analytics/revenue-trends': {
    get: operation({ summary: 'Get revenue trends', tag: 'SuperAdmin' }),
  },
  '/api/superadmin/analytics/subscriptions-list': {
    get: operation({ summary: 'Get subscriptions list', tag: 'SuperAdmin' }),
  },
  '/api/superadmin/schools': {
    get: operation({ summary: 'List schools', tag: 'SuperAdmin' }),
    post: operation({
      summary: 'Create school',
      tag: 'SuperAdmin',
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
  },
  '/api/superadmin/schools/{id}': {
    get: operation({
      summary: 'Get school by id',
      tag: 'SuperAdmin',
      parameters: [idParam('id')],
    }),
    put: operation({
      summary: 'Update school',
      tag: 'SuperAdmin',
      parameters: [idParam('id')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
    delete: operation({
      summary: 'Delete school',
      tag: 'SuperAdmin',
      parameters: [idParam('id')],
    }),
  },
  '/api/superadmin/schools/{id}/status': {
    patch: operation({
      summary: 'Update school status',
      tag: 'SuperAdmin',
      parameters: [idParam('id')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
  },
  '/api/superadmin/schools/{id}/subscription': {
    patch: operation({
      summary: 'Update school subscription',
      tag: 'SuperAdmin',
      parameters: [idParam('id')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
  },
};
