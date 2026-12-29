/**
 * Last line of defence for error replies written by hand in controllers
 * (`res.status(500).json({ message, error: err.message })`).
 *
 * 1. Bad input that only failed inside Mongoose (a broken id, a wrong type,
 *    a value outside a list) is the caller's mistake, so it becomes a 400.
 * 2. Internal error text is never sent to the browser on a 5xx. It is
 *    logged on the server instead.
 */
import logger from '../config/logger.js';

const BAD_INPUT_PATTERNS = [
  /Cast to \w+ failed/i,
  /validation failed/i,
  /is not a valid enum value/i,
  /embedded null byte/i,
  /BSON field '\w+' value must be/i,
  /Invalid character in header content/i,
];

export const looksLikeBadInput = (text) =>
  typeof text === 'string' && BAD_INPUT_PATTERNS.some((re) => re.test(text));

export const safeJsonErrors = (req, res, next) => {
  const originalJson = res.json.bind(res);

  res.json = (body) => {
    if (res.statusCode >= 500 && body && typeof body === 'object') {
      const detail = body.error;
      if (detail !== undefined) {
        logger.error('Request failed', {
          method: req.method,
          path: req.originalUrl,
          detail: typeof detail === 'string' ? detail : String(detail),
        });
        const rest = { ...body };
        delete rest.error;
        delete rest.stack;
        if (looksLikeBadInput(detail)) {
          res.status(400);
          return originalJson({
            ...rest,
            success: false,
            message: 'Invalid input. Please check the values and try again.',
          });
        }
        return originalJson(rest);
      }
    }
    return originalJson(body);
  };

  next();
};

export default safeJsonErrors;
