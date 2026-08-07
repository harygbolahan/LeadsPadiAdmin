/**
 * Convert integer cents to major Naira units and format with ₦ symbol.
 * Example: 1500000 cents -> ₦15,000.00
 */
export function formatNaira(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || isNaN(cents)) return '₦0.00';
  const major = cents / 100;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
    .format(major)
    .replace('NGN', '₦')
    .trim();
}

/**
 * Convert integer cents to major numerical value.
 * Example: 1500000 -> 15000
 */
export function centsToMajor(cents: number): number {
  return cents / 100;
}

/**
 * Convert major numerical value to integer cents.
 * Example: 15000 -> 1500000
 */
export function majorToCents(major: number): number {
  return Math.round(major * 100);
}

/**
 * Format ISO8601 date string to human readable format.
 */
export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return 'N/A';
  try {
    const d = new Date(isoString);
    return d.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

/**
 * Format ISO date only.
 */
export function formatDate(isoString: string | null | undefined): string {
  if (!isoString) return 'N/A';
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return isoString;
  }
}
