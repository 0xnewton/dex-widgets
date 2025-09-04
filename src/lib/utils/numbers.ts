/**
 * Convert a number or numeric string into a comma-separated string.
 * Examples:
 *   formatWithCommas(1234567.89)    -> "1,234,567.89"
 *   formatWithCommas("1000000.50")  -> "1,000,000.50"
 *   formatWithCommas("1234.")       -> "1,234."
 *   formatWithCommas("")            -> ""
 */
export const formatWithCommas = (value: number | string): string => {
  if (value === null || value === undefined) return "";

  // Keep as string so we don’t lose formatting
  const str = String(value);
  if (str.trim() === "") return "";

  const [intPart, fracPart] = str.split(".");

  // Add commas to the integer part only
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  return fracPart !== undefined ? `${withCommas}.${fracPart}` : withCommas;
};
