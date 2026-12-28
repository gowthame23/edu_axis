import { operation, jsonBody, idParam } from '../swaggerHelpers.js';

export const sharedPaths = {
  '/api/messages/conversations': {
    get: operation({ summary: 'Get all conversations', tag: 'Messages' }),
  },
  '/api/messages': {
    post: operation({
      summary: 'Send message',
      tag: 'Messages',
      requestBody: jsonBody({
        type: 'object',
        required: ['recipientId', 'text'],
        properties: {
          recipientId: { type: 'string' },
          text: { type: 'string' },
        },
      }),
    }),
  },
  '/api/messages/read': {
    post: operation({
      summary: 'Mark conversation as read',
      tag: 'Messages',
      requestBody: jsonBody({
        type: 'object',
        required: ['otherUserId'],
        properties: { otherUserId: { type: 'string' } },
      }),
    }),
  },
  '/api/messages/{messageId}': {
    delete: operation({
      summary: 'Delete message',
      tag: 'Messages',
      parameters: [idParam('messageId')],
    }),
  },
  '/api/messages/conversation/{otherUserId}': {
    delete: operation({
      summary: 'Delete conversation',
      tag: 'Messages',
      parameters: [idParam('otherUserId')],
    }),
  },
  '/api/messages/{userId}': {
    get: operation({
      summary: 'Get conversation with user',
      tag: 'Messages',
      parameters: [idParam('userId')],
    }),
  },

  '/api/enrollments/student/{studentId}': {
    get: operation({
      summary: 'Get student enrollments',
      tag: 'Enrollments',
      parameters: [idParam('studentId')],
    }),
  },
  '/api/enrollments/available/{studentId}': {
    get: operation({
      summary: 'Get available courses for student',
      tag: 'Enrollments',
      parameters: [idParam('studentId')],
    }),
  },
  '/api/enrollments/enroll': {
    post: operation({
      summary: 'Enroll student to course',
      tag: 'Enrollments',
      requestBody: jsonBody({
        type: 'object',
        required: ['studentId', 'courseId'],
        properties: {
          studentId: { type: 'string' },
          courseId: { type: 'string' },
        },
      }),
    }),
  },
  '/api/enrollments/stats/{courseId}': {
    get: operation({
      summary: 'Get course enrollment stats',
      tag: 'Enrollments',
      parameters: [idParam('courseId')],
    }),
  },
  '/api/enrollments/{enrollmentId}': {
    put: operation({
      summary: 'Update enrollment',
      tag: 'Enrollments',
      parameters: [idParam('enrollmentId')],
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
  },
  '/api/enrollments/drop/{enrollmentId}': {
    delete: operation({
      summary: 'Drop enrollment',
      tag: 'Enrollments',
      parameters: [idParam('enrollmentId')],
    }),
  },

  '/api/quiz': {
    post: operation({
      summary: 'Create quiz (teacher/admin)',
      tag: 'Quiz',
      requestBody: jsonBody({ type: 'object', additionalProperties: true }),
    }),
  },
  '/api/quiz/{quizId}': {
    get: operation({
      summary: 'Get quiz details',
      tag: 'Quiz',
      parameters: [idParam('quizId')],
    }),
  },
  '/api/quiz/check/{quizId}/{studentId}': {
    get: operation({
      summary: 'Check quiz prerequisite',
      tag: 'Quiz',
      parameters: [idParam('quizId'), idParam('studentId')],
    }),
  },
  '/api/quiz/attempt/start': {
    post: operation({
      summary: 'Start quiz attempt',
      tag: 'Quiz',
      requestBody: jsonBody({
        type: 'object',
        required: ['quizId', 'studentId'],
        properties: {
          quizId: { type: 'string' },
          studentId: { type: 'string' },
        },
      }),
    }),
  },
  '/api/quiz/attempt/submit': {
    post: operation({
      summary: 'Submit quiz attempt',
      tag: 'Quiz',
      requestBody: jsonBody({
        type: 'object',
        required: ['attemptId', 'answers'],
        properties: {
          attemptId: { type: 'string' },
          answers: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                questionId: { type: 'string' },
                answer: { type: 'string' },
              },
            },
          },
        },
      }),
    }),
  },
  '/api/quiz/results/{attemptId}': {
    get: operation({
      summary: 'Get quiz results',
      tag: 'Quiz',
      parameters: [idParam('attemptId')],
    }),
  },
  '/api/quiz/attempts/{studentId}/{courseId}': {
    get: operation({
      summary: 'Get student quiz attempts',
      tag: 'Quiz',
      parameters: [idParam('studentId'), idParam('courseId')],
    }),
  },

  '/api/feedback': {
    post: operation({
      summary: 'Submit course feedback',
      tag: 'Feedback',
      requestBody: jsonBody({
        type: 'object',
        required: ['type', 'courseId', 'rating'],
        properties: {
          studentId: {
            type: 'string',
            description: 'Optional when anonymous feedback is true',
          },
          type: { type: 'string', enum: ['course'], example: 'course' },
          courseId: { type: 'string' },
          rating: {
            type: 'object',
            required: ['overall'],
            properties: {
              overall: {
                type: 'integer',
                minimum: 1,
                maximum: 5,
                example: 4,
              },
              contentQuality: {
                type: 'integer',
                minimum: 0,
                maximum: 5,
                example: 4,
              },
              teacherPerformance: {
                type: 'integer',
                minimum: 0,
                maximum: 5,
                example: 5,
              },
              materialRelevance: {
                type: 'integer',
                minimum: 0,
                maximum: 5,
                example: 4,
              },
              difficulty: {
                type: 'integer',
                minimum: 0,
                maximum: 5,
                example: 3,
              },
            },
          },
          comments: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          areasForImprovement: { type: 'array', items: { type: 'string' } },
          suggestions: { type: 'string' },
          isAnonymous: { type: 'boolean', example: true },
        },
      }),
    }),
  },
  '/api/feedback/student/{studentId}': {
    get: operation({
      summary: 'Get student feedback',
      tag: 'Feedback',
      parameters: [idParam('studentId')],
    }),
  },
  '/api/feedback/course/{courseId}': {
    get: operation({
      summary: 'Get course feedback',
      tag: 'Feedback',
      parameters: [idParam('courseId')],
    }),
  },
  '/api/feedback/module/{moduleId}': {
    get: operation({
      summary: 'Get module feedback',
      tag: 'Feedback',
      parameters: [idParam('moduleId')],
    }),
  },
  '/api/feedback/dashboard': {
    get: operation({
      summary: 'Get feedback dashboard (admin)',
      tag: 'Feedback',
    }),
  },
  '/api/feedback/{feedbackId}/review': {
    put: operation({
      summary: 'Review feedback (admin)',
      tag: 'Feedback',
      parameters: [idParam('feedbackId')],
      requestBody: jsonBody({
        type: 'object',
        required: ['status'],
        properties: {
          status: {
            type: 'string',
            enum: ['reviewed', 'flagged', 'resolved'],
          },
          notes: { type: 'string' },
        },
      }),
    }),
  },

  '/api/analytics/student/{studentId}/{courseId}': {
    get: operation({
      summary: 'Get student performance by course',
      tag: 'Analytics',
      parameters: [idParam('studentId'), idParam('courseId')],
    }),
  },
  '/api/analytics/student/{studentId}': {
    get: operation({
      summary: 'Get student performance',
      tag: 'Analytics',
      parameters: [idParam('studentId')],
    }),
  },
  '/api/analytics/update/{studentId}/{courseId}': {
    post: operation({
      summary: 'Update student performance',
      tag: 'Analytics',
      parameters: [idParam('studentId'), idParam('courseId')],
    }),
  },
  '/api/analytics/at-risk/{courseId}': {
    get: operation({
      summary: 'Get at-risk students',
      tag: 'Analytics',
      parameters: [idParam('courseId')],
    }),
  },
  '/api/analytics/class-report/{courseId}': {
    get: operation({
      summary: 'Get class performance report',
      tag: 'Analytics',
      parameters: [idParam('courseId')],
    }),
  },
  '/api/analytics/trend/{studentId}/{courseId}': {
    get: operation({
      summary: 'Get trend by course',
      tag: 'Analytics',
      parameters: [idParam('studentId'), idParam('courseId')],
    }),
  },
  '/api/analytics/trend/{studentId}': {
    get: operation({
      summary: 'Get overall trend',
      tag: 'Analytics',
      parameters: [idParam('studentId')],
    }),
  },

  '/api/search': {
    get: operation({
      summary: 'Global search across users, courses and library',
      tag: 'Search',
      parameters: [
        {
          in: 'query',
          name: 'q',
          required: true,
          schema: { type: 'string' },
          description: 'Search term (min 2 characters)',
        },
        {
          in: 'query',
          name: 'type',
          required: false,
          schema: {
            type: 'string',
            enum: ['all', 'users', 'courses', 'library'],
          },
          description: 'Optional entity filter',
        },
        {
          in: 'query',
          name: 'limit',
          required: false,
          schema: { type: 'integer', minimum: 1, maximum: 50 },
          description: 'Max results to return',
        },
        {
          in: 'query',
          name: 'schoolId',
          required: false,
          schema: { type: 'string' },
          description: 'Required for superadmin search context',
        },
      ],
    }),
  },

  '/api/search/reindex': {
    post: operation({
      summary: 'Reindex school search data into Solr (admin/superadmin)',
      tag: 'Search',
      parameters: [
        {
          in: 'query',
          name: 'schoolId',
          required: false,
          schema: { type: 'string' },
          description: 'Required when caller is superadmin',
        },
      ],
    }),
  },

  '/api/integrations/public-holidays': {
    get: operation({
      summary: 'Get public holidays from external provider (B2C)',
      tag: 'Integrations',
      parameters: [
        {
          in: 'query',
          name: 'countryCode',
          required: false,
          schema: { type: 'string', example: 'IN' },
          description: 'ISO country code',
        },
        {
          in: 'query',
          name: 'year',
          required: false,
          schema: { type: 'integer', example: 2026 },
          description: 'Calendar year',
        },
      ],
    }),
  },

  '/api/integrations/exchange-rates': {
    get: operation({
      summary: 'Get exchange rates from external provider (B2C)',
      tag: 'Integrations',
      parameters: [
        {
          in: 'query',
          name: 'base',
          required: false,
          schema: { type: 'string', example: 'INR' },
          description: 'Base currency code',
        },
        {
          in: 'query',
          name: 'target',
          required: false,
          schema: { type: 'string', example: 'USD' },
          description: 'Target currency code',
        },
      ],
    }),
  },

  '/api/b2b/v1/schools/{schoolCode}/summary': {
    get: operation({
      summary: 'Get school summary for partner integrations (B2B)',
      tag: 'B2B',
      secured: false,
      security: [{ apiKeyAuth: [] }],
      parameters: [
        idParam(
          'schoolCode',
          'School code, or Mongo id if you already have it',
        ),
      ],
      extraResponses: {
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    }),
  },

  '/api/b2b/v1/integrations/public-holidays': {
    get: operation({
      summary: 'Get public holidays feed for partner integrations (B2B)',
      tag: 'B2B',
      secured: false,
      security: [{ apiKeyAuth: [] }],
      parameters: [
        {
          in: 'query',
          name: 'countryCode',
          required: false,
          schema: { type: 'string', example: 'IN' },
        },
        {
          in: 'query',
          name: 'year',
          required: false,
          schema: { type: 'integer', example: 2026 },
        },
      ],
      extraResponses: {
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { $ref: '#/components/responses/Forbidden' },
      },
    }),
  },
};
