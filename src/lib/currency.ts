const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an integer amount in paise (e.g., 18500) to INR string ("₹185.00").
 */
export function formatPaiseToINR(priceInPaise: number): string {
  return inrFormatter.format(priceInPaise / 100);
}
