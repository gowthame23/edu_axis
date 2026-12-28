/**
 * Turn user-typed search text into a literal pattern for MongoDB `$regex`.
 *
 * Without this, characters such as `(`, `*` or `+` are treated as regex syntax:
 * a search for "(" makes the query fail, and a crafted pattern can make the
 * database slow (ReDoS). Non-string input (arrays, objects) is turned into text.
 */
export const escapeRegex = (value) =>
  String(value ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default escapeRegex;
