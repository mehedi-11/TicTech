/**
 * Formats an integer/number amount in Bangladeshi Taka (BDT), e.g., BDT 45,999.
 */
export const formatBDT = (amount) => {
  const numeric = Number(amount) || 0;
  return `BDT ${Math.round(numeric).toLocaleString('en-US')}`;
};
