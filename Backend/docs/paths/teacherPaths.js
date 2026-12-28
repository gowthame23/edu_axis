import {
  operation,
  jsonBody,
  multipartBody,
  idParam,
} from '../swaggerHelpers.js';

export const teacherPaths = {
  '/api/teacher/dashboard': {
    get: operation({ summary: 'Get teacher dashboard', tag: 'Teacher' }),
  },
  '/api/teacher/courses': {
    get: operation({ summary: 'Get teacher courses', tag: 'Teacher' }),
  },
  '/api/teacher/students': {
    get: operation({ summary: 'Get assigned students', tag: 'Teacher' }),
  },
  '/api/teacher/attendance': {
    post: operation({
      summary: 'Mark attendance',
      tag: 'Teacher',
      requestBody: jsonBody({
        $ref: '#/components/schemas/TeacherMarkAttendanceRequest',
      }),
    }),
    get: operation({
      summary: 'Get attendance for course',
      tag: 'Teacher',
      parameters: [
        {
          in: 'query',
          name: 'courseId',
          required: true,
          schema: { type: 'string' },
          description: 'Course identifier',
        },
        {
          in: 'query',
          name: 'date',
          required: false,
          schema: { type: 'string', format: 'date' },
          description: 'Attendance date',
        },
      ],
    }),
  },
  '/api/teacher/grades': {
    post: operation({
      summary: 'Submit grades',
      tag: 'Teacher',
      requestBody: jsonBody({
        type: 'object',
        required: ['courseId', 'grades'],
        properties: {
          courseId: { type: 'string' },
          grades: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                studentId: { type: 'string' },
                score: { type: 'number' },
                remarks: { type: 'string' },
              },
            },
          },
        },
      }),
    }),
  },
  '/api/teacher/assignments': {
    get: operation({ summary: 'Get assignments', tag: 'Teacher' }),
    post: operation({
      summary: 'Create assignment with attachments',
      tag: 'Teacher',
      requestBody: multipartBody({
        type: 'object',
        required: ['courseId', 'title', 'dueDate'],
        properties: {
          courseId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          dueDate: { type: 'string', format: 'date-time' },
          attachments: {
            type: 'array',
            items: { type: 'string', format: 'binary' },
          },
        },
      }),
    }),
  },
  '/api/teacher/assignments/{assignmentId}/submissions': {
    get: operation({
      summary: 'Get assignment submissions',
      tag: 'Teacher',
      parameters: [idParam('assignmentId')],
    }),
  },
  '/api/teacher/announcements': {
    get: operation({ summary: 'Get teacher announcements', tag: 'Teacher' }),
    post: operation({
      summary: 'Create announcement',
      tag: 'Teacher',
      requestBody: jsonBody({
        type: 'object',
        required: ['title', 'message'],
        properties: {
          title: { type: 'string' },
          message: { type: 'string' },
          courseId: { type: 'string' },
        },
      }),
    }),
  },
  '/api/teacher/announcements/{id}': {
    delete: operation({
      summary: 'Delete announcement',
      tag: 'Teacher',
      parameters: [idParam('id')],
    }),
  },
  '/api/teacher/library': {
    get: operation({
      summary: 'Get teacher library resources',
      tag: 'Teacher',
    }),
    post: operation({
      summary: 'Create library resource',
      tag: 'Teacher',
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
  '/api/teacher/timetable': {
    get: operation({ summary: 'Get teacher timetable', tag: 'Teacher' }),
  },
  '/api/teacher/schedule': {
    get: operation({ summary: 'Get teacher schedule', tag: 'Teacher' }),
    post: operation({
      summary: 'Create schedule entry',
      tag: 'Teacher',
      requestBody: jsonBody({
        type: 'object',
        required: ['dayOfWeek', 'startTime', 'endTime', 'subject'],
        properties: {
          dayOfWeek: { type: 'string' },
          startTime: { type: 'string', example: '09:00' },
          endTime: { type: 'string', example: '10:00' },
          subject: { type: 'string' },
        },
      }),
    }),
  },
  '/api/teacher/schedule/{id}': {
    delete: operation({
      summary: 'Delete schedule entry',
      tag: 'Teacher',
      parameters: [idParam('id')],
    }),
  },
  '/api/teacher/leave-requests': {
    post: operation({
      summary: 'Apply for leave',
      tag: 'Teacher',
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
    get: operation({ summary: 'Get leave requests', tag: 'Teacher' }),
  },
  '/api/teacher/study-materials': {
    post: operation({
      summary: 'Upload study material',
      tag: 'Teacher',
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
    get: operation({
      summary: 'Get uploaded study materials',
      tag: 'Teacher',
    }),
  },
  '/api/teacher/study-materials/{id}': {
    delete: operation({
      summary: 'Delete study material',
      tag: 'Teacher',
      parameters: [idParam('id')],
    }),
  },
};
