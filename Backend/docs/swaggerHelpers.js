const bearerAuth = [{ bearerAuth: [] }];

const commonErrorResponses = {
  400: { $ref: '#/components/responses/BadRequest' },
  401: { $ref: '#/components/responses/Unauthorized' },
  403: { $ref: '#/components/responses/Forbidden' },
  404: { $ref: '#/components/responses/NotFound' },
  500: { $ref: '#/components/responses/ServerError' },
};

const successResponse = (
  description = 'Successful response',
  schemaRef = '#/components/schemas/ApiEnvelope',
) => ({
  description,
  content: {
    'application/json': {
      schema: { $ref: schemaRef },
    },
  },
});

export const operation = ({
  summary,
  tag,
  secured = true,
  security,
  parameters,
  requestBody,
  successCode = 200,
  successDescription,
  successSchemaRef,
  extraResponses,
}) => ({
  tags: [tag],
  summary,
  ...(security && security.length
    ? { security }
    : secured
      ? { security: bearerAuth }
      : {}),
  ...(parameters ? { parameters } : {}),
  ...(requestBody ? { requestBody } : {}),
  responses: {
    [successCode]: successResponse(successDescription, successSchemaRef),
    ...(secured
      ? commonErrorResponses
      : { 400: commonErrorResponses[400], 500: commonErrorResponses[500] }),
    ...(extraResponses || {}),
  },
});

export const jsonBody = (schema, required = true) => ({
  required,
  content: {
    'application/json': {
      schema,
    },
  },
});

export const multipartBody = (schema, required = true) => ({
  required,
  content: {
    'multipart/form-data': {
      schema,
    },
  },
});

export const idParam = (name, description = 'Unique identifier') => ({
  in: 'path',
  name,
  required: true,
  schema: { type: 'string' },
  description,
});

export const openApiBase = {
  openapi: '3.0.3',
  info: {
    title: 'EduAxis API',
    version: '1.0.0',
    description:
      'API for the EduAxis school management backend.',
    contact: {
      name: 'EduAxis API Support',
    },
    license: {
      name: 'ISC',
    },
  },
  servers: [
    {
      url: `http://localhost:${process.env.PORT || 5000}`,
      description: 'Development server',
    },
    {
      url: 'https://eduaxis-backend.onrender.com',
      description: 'Production server',
    },
  ],
  tags: [
    { name: 'System', description: 'System and security utility endpoints' },
    { name: 'Auth', description: 'Authentication and account actions' },
    { name: 'Student', description: 'Student role endpoints and features' },
    { name: 'Teacher', description: 'Teacher role endpoints and features' },
    { name: 'Admin', description: 'School administrator endpoints' },
    { name: 'SuperAdmin', description: 'Platform super admin endpoints' },
    { name: 'Messages', description: 'Direct messaging endpoints' },
    { name: 'Enrollments', description: 'Enrollment management endpoints' },
    { name: 'Quiz', description: 'Quiz lifecycle and attempts' },
    { name: 'Feedback', description: 'Feedback and moderation endpoints' },
    { name: 'Analytics', description: 'Performance analytics endpoints' },
    {
      name: 'Search',
      description: 'Cross-entity search endpoints (Solr/Mongo fallback)',
    },
    {
      name: 'Integrations',
      description: 'B2C external service integrations consumed by EduAxis',
    },
    {
      name: 'B2B',
      description: 'Partner-facing APIs exposed for third-party systems',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      apiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'x-api-key',
      },
    },
    responses: {
      BadRequest: {
        description: 'Bad request',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      Unauthorized: {
        description: 'Authentication required or token invalid',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      Forbidden: {
        description: 'Authenticated but not authorized for this action',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      NotFound: {
        description: 'Requested resource was not found',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
      ServerError: {
        description: 'Internal server error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorResponse' },
          },
        },
      },
    },
    schemas: {
      ApiEnvelope: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: {
            type: 'string',
            example: 'Request processed successfully',
          },
          data: { type: 'object', additionalProperties: true },
        },
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation failed' },
          error: { type: 'string', example: 'Bad Request' },
          details: { type: 'object', additionalProperties: true },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password', 'role'],
        properties: {
          name: { type: 'string', example: 'John Doe' },
          email: {
            type: 'string',
            format: 'email',
            example: 'john@example.com',
          },
          password: {
            type: 'string',
            format: 'password',
            minLength: 6,
            example: 'StrongPass123',
          },
          role: {
            type: 'string',
            enum: ['student', 'teacher', 'admin', 'superadmin'],
            example: 'student',
          },
          schoolId: { type: 'string', example: '65db6a1c2e1f4f0012ab3c45' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: {
            type: 'string',
            format: 'email',
            example: 'john@example.com',
          },
          password: {
            type: 'string',
            format: 'password',
            example: 'StrongPass123',
          },
        },
      },
      ChangePasswordRequest: {
        type: 'object',
        required: ['currentPassword', 'newPassword'],
        properties: {
          currentPassword: { type: 'string', format: 'password' },
          newPassword: { type: 'string', format: 'password', minLength: 6 },
        },
      },
      CreateUserRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Jane Smith' },
          email: {
            type: 'string',
            format: 'email',
            example: 'jane@school.com',
          },
          password: {
            type: 'string',
            format: 'password',
            minLength: 6,
            example: 'SecurePass123',
          },
          role: {
            type: 'string',
            enum: ['student', 'teacher'],
            example: 'student',
          },
          phone: { type: 'string', example: '+1234567890' },
          dateOfBirth: {
            type: 'string',
            format: 'date',
            example: '2005-03-15',
          },
          grade: { type: 'string', example: '10' },
          section: { type: 'string', example: 'A' },
        },
      },
      CreateCourseRequest: {
        type: 'object',
        properties: {
          name: { type: 'string', example: 'Mathematics' },
          code: { type: 'string', example: 'MATH-101' },
          description: {
            type: 'string',
            example: 'Introduction to Mathematics',
          },
          teacher: { type: 'string', example: 'Dr. Smith' },
          teacherId: { type: 'string', example: '65db6a1c2e1f4f0012ab3c45' },
          credits: { type: 'number', example: 3 },
          grade: { type: 'string', example: '10' },
          semester: { type: 'string', example: 'Fall' },
        },
      },
      CreateFeeRequest: {
        type: 'object',
        required: ['title', 'amount', 'dueDate'],
        properties: {
          title: { type: 'string', example: 'Tuition Fee' },
          amount: { type: 'number', example: 5000 },
          dueDate: {
            type: 'string',
            format: 'date-time',
            example: '2025-12-31',
          },
          description: {
            type: 'string',
            example: 'Annual tuition fee for academic year 2025-2026',
          },
          academicYear: { type: 'string', example: '2025-2026' },
          semester: { type: 'string', example: 'Fall' },
          appliesTo: {
            type: 'string',
            enum: ['all', 'grade-specific'],
            example: 'all',
          },
          grades: {
            type: 'array',
            items: { type: 'string' },
            example: ['10', '11'],
          },
        },
      },
      CreatePaymentRequest: {
        type: 'object',
        required: ['studentId', 'feeId', 'amount', 'paymentMethod'],
        properties: {
          studentId: { type: 'string', example: '65db6a1c2e1f4f0012ab3c45' },
          feeId: { type: 'string', example: '65db6a1c2e1f4f0012ab3c46' },
          amount: { type: 'number', example: 5000 },
          paymentMethod: { type: 'string', example: 'credit_card' },
          transactionId: { type: 'string', example: 'TXN123456789' },
          remarks: { type: 'string', example: 'Payment for tuition fee' },
        },
      },
      TeacherMarkAttendanceRequest: {
        type: 'object',
        required: ['studentId', 'courseId', 'status'],
        properties: {
          studentId: { type: 'string', example: '65db6a1c2e1f4f0012ab3c45' },
          courseId: { type: 'string', example: '65db6a1c2e1f4f0012ab3c46' },
          status: {
            type: 'string',
            enum: ['present', 'absent', 'late', 'excused'],
            example: 'present',
          },
          date: { type: 'string', format: 'date', example: '2026-04-07' },
          remarks: {
            type: 'string',
            example: 'Arrived late due to transport issue',
          },
        },
      },
      SendFeeRemindersRequest: {
        type: 'object',
        properties: {
          grade: { type: 'string', example: '10' },
          section: { type: 'string', example: 'A' },
          feeId: { type: 'string', example: '65db6a1c2e1f4f0012ab3c46' },
        },
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: {
            type: 'string',
            enum: ['student', 'teacher', 'admin', 'superadmin'],
          },
          school: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
};
