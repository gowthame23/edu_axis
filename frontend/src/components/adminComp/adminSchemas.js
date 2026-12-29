import * as yup from 'yup';

// User creation validation schema
export const userSchema = yup
  .object({
    name: yup
      .string()
      .required('Name is required')
      .min(2, 'Name must be at least 2 characters long')
      .max(50, 'Name must not exceed 50 characters')
      .matches(/^[a-zA-Z\s]+$/, 'Name must contain only letters and spaces')
      .test(
        'no-leading-trailing-spaces',
        'Name cannot start or end with spaces',
        (value) => (value ? value.trim() === value : true),
      ),
    email: yup
      .string()
      .required('Email is required')
      .email('Please enter a valid email address')
      .matches(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format')
      .max(100, 'Email must not exceed 100 characters')
      .test('no-spaces', 'Email cannot contain spaces', (value) =>
        value ? !value.includes(' ') : true,
      ),
    phone: yup
      .string()
      .required('Phone number is required')
      .matches(/^\d{10}$/, 'Phone number must be exactly 10 digits')
      .length(10, 'Phone number must be exactly 10 digits'),
    dateOfBirth: yup
      .string()
      .required('Date of birth is required')
      .matches(
        /^(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[0-2])-\d{4}$/,
        'Date must be in DD-MM-YYYY format',
      )
      .test('valid-date', 'Please enter a valid date', function (value) {
        if (!value) return false;
        const [day, month, year] = value.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return (
          date.getDate() === day &&
          date.getMonth() === month - 1 &&
          date.getFullYear() === year
        );
      })
      .test('age', 'User must be at least 5 years old', function (value) {
        if (!value) return false;
        const [day, month, year] = value.split('-').map(Number);
        const birthDate = new Date(year, month - 1, day);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (
          monthDiff < 0 ||
          (monthDiff === 0 && today.getDate() < birthDate.getDate())
        ) {
          return age - 1 >= 5;
        }
        return age >= 5;
      })
      .test('max-age', 'Please enter a valid date of birth', function (value) {
        if (!value) return false;
        const [day, month, year] = value.split('-').map(Number);
        const birthDate = new Date(year, month - 1, day);
        const today = new Date();
        return birthDate <= today;
      }),
    role: yup
      .string()
      .oneOf(['student', 'teacher', 'admin'], 'Please select a valid role')
      .required('Role is required'),
    password: yup
      .string()
      .required('Password is required')
      .min(8, 'Password must be at least 8 characters long')
      .max(50, 'Password must not exceed 50 characters')
      .matches(
        /^(?=.*[a-zA-Z])(?=.*\d)/,
        'Password must contain at least one letter and one number',
      ),
    grade: yup.string().when('role', {
      is: 'student',
      then: (schema) =>
        schema
          .required('Grade is required for students')
          .matches(
            /^(1|2|3|4|5|6|7|8|9|10|11|12)$/,
            'Please select a valid grade',
          ),
      otherwise: (schema) => schema.notRequired(),
    }),
    section: yup
      .string()
      .matches(/^[A-D]?$/, 'Section must be A, B, C, or D')
      .notRequired(),
  })
  .required();

// Course validation schema
export const courseSchema = yup
  .object({
    name: yup
      .string()
      .required('Course name is required')
      .min(2, 'Course name must be at least 2 characters')
      .max(100, 'Course name must not exceed 100 characters')
      .matches(
        /^(?=.*[a-zA-Z])[a-zA-Z0-9\s\-&().,]+$/,
        'Course name must contain at least one letter and only valid characters',
      )
      .trim(),
    code: yup
      .string()
      .required('Course code is required')
      .min(3, 'Course code must be at least 3 characters')
      .max(10, 'Course code must not exceed 10 characters')
      .matches(
        /^[A-Z0-9-]+$/,
        'Course code must be uppercase letters, numbers, or hyphens',
      )
      .trim(),
    description: yup
      .string()
      .max(500, 'Description must not exceed 500 characters')
      .notRequired(),
    teacher: yup
      .string()
      .max(100, 'Teacher name must not exceed 100 characters')
      .notRequired(),
    credits: yup
      .number()
      .required('Credits are required')
      .min(1, 'Credits must be at least 1')
      .max(6, 'Credits cannot exceed 6')
      .integer('Credits must be a whole number'),
    grade: yup
      .number()
      .required('Grade is required')
      .min(1, 'Grade must be at least 1')
      .max(12, 'Grade cannot exceed 12')
      .integer('Grade must be a whole number'),
    status: yup
      .string()
      .oneOf(['active', 'inactive', 'archived'], 'Invalid status')
      .required('Status is required'),
  })
  .required();

// Fee form validation schema
export const feeSchema = yup
  .object({
    title: yup
      .string()
      .required('Fee title is required')
      .min(3, 'Title must be at least 3 characters')
      .max(100, 'Title must not exceed 100 characters')
      .matches(
        /^[a-zA-Z0-9\s\-_.,]+$/,
        'Title can only contain letters, numbers, spaces, and basic punctuation',
      )
      .test(
        'no-leading-trailing-spaces',
        'Title cannot start or end with spaces',
        (value) => (value ? value.trim() === value : true),
      ),
    amount: yup
      .number()
      .required('Amount is required')
      .positive('Amount must be a positive number')
      .min(1, 'Amount must be at least 1')
      .max(1000000, 'Amount must not exceed 1,000,000')
      .typeError('Amount must be a valid number'),
    description: yup
      .string()
      .max(500, 'Description must not exceed 500 characters')
      .notRequired(),
    dueDate: yup
      .string()
      .required('Due date is required')
      .test(
        'future-date',
        'Due date must be today or in the future',
        function (value) {
          if (!value) return false;
          const dueDate = new Date(value);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          dueDate.setHours(0, 0, 0, 0);
          return dueDate >= today;
        },
      ),
    semester: yup
      .string()
      .oneOf(
        ['Annual', 'Fall', 'Spring', 'Summer'],
        'Please select a valid semester',
      )
      .required('Semester is required'),
    appliesTo: yup
      .string()
      .oneOf(['all', 'grade-specific'], 'Invalid option')
      .required('Please specify who this fee applies to'),
    grades: yup
      .array()
      .of(
        yup.string().matches(/^(1|2|3|4|5|6|7|8|9|10|11|12)$/, 'Invalid grade'),
      )
      .when('appliesTo', {
        is: 'grade-specific',
        then: (schema) => schema.min(1, 'Select at least one grade'),
        otherwise: (schema) => schema.notRequired(),
      }),
  })
  .required();
