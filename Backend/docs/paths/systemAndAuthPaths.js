import { operation, jsonBody } from '../swaggerHelpers.js';

export const systemAndAuthPaths = {
  '/api/health': {
    get: operation({
      summary: 'Health check',
      tag: 'System',
      secured: false,
    }),
  },

  '/api/auth/register': {
    post: operation({
      summary: 'Register new user',
      tag: 'Auth',
      secured: false,
      requestBody: jsonBody({ $ref: '#/components/schemas/RegisterRequest' }),
      successCode: 201,
    }),
  },
  '/api/auth/login': {
    post: operation({
      summary: 'Login user',
      tag: 'Auth',
      secured: false,
      requestBody: jsonBody({ $ref: '#/components/schemas/LoginRequest' }),
    }),
  },
  '/api/auth/logout': {
    post: operation({
      summary: 'Logout current user',
      tag: 'Auth',
      secured: false,
    }),
  },
  '/api/auth/me': {
    get: operation({ summary: 'Get current user profile', tag: 'Auth' }),
  },
  '/api/auth/change-password': {
    post: operation({
      summary: 'Change user password',
      tag: 'Auth',
      requestBody: jsonBody({
        $ref: '#/components/schemas/ChangePasswordRequest',
      }),
    }),
  },
};
