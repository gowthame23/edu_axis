import swaggerJSDoc from 'swagger-jsdoc';
import { openApiBase } from './swaggerHelpers.js';
import { systemAndAuthPaths } from './paths/systemAndAuthPaths.js';
import { studentPaths } from './paths/studentPaths.js';
import { teacherPaths } from './paths/teacherPaths.js';
import { adminPaths } from './paths/adminPaths.js';
import { sharedPaths } from './paths/sharedPaths.js';

const openApiDefinition = {
  ...openApiBase,
  paths: {
    ...systemAndAuthPaths,
    ...studentPaths,
    ...teacherPaths,
    ...adminPaths,
    ...sharedPaths,
  },
};

const options = {
  definition: openApiDefinition,
  apis: [],
};

const swaggerSpec = swaggerJSDoc(options);

export default swaggerSpec;
