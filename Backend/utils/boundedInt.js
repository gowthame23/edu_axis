/**
 * Read a whole number from the query string and keep it inside [min, max].
 * Anything missing or not a number gives the fallback. This stops a request
 * like ?months=999999999999 from making the server loop for minutes.
 */
export const boundedInt = (value, fallback, min, max) => {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
};

export default boundedInt;
