/**
 * Currency Utilities for Strict Integer-Paise Arithmetic
 * Eliminates IEEE 754 floating point inaccuracies in financial calculations.
 */

/**
 * Formats integer paise into standard Indian Rupee string (e.g. 50000 paise -> "₹500.00")
 */
export function formatPaise(paise: number, includeSymbol = true): string {
  const safePaise = Math.round(Number(paise) || 0);
  const rupees = safePaise / 100;
  
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);

  return includeSymbol ? `₹${formatted}` : formatted;
}

/**
 * Converts integer paise to numerical Rupee value
 */
export function paiseToRupees(paise: number): number {
  return Math.round(Number(paise) || 0) / 100;
}

/**
 * Converts a string or numeric rupee input into integer paise (e.g. 12.50 -> 1250)
 */
export function rupeesToPaise(rupees: number | string): number {
  const parsed = typeof rupees === 'string' ? parseFloat(rupees.trim()) : rupees;
  if (isNaN(parsed) || parsed < 0) return 0;
  return Math.round(parsed * 100);
}

/**
 * Formats ISO timestamp to human readable local datetime
 */
export function formatDateTime(isoString: string): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(d);
  } catch {
    return isoString;
  }
}

/**
 * Returns truncated hash/identifier for clean UI display
 */
export function truncateIdentifier(str: string, lead = 6, tail = 4): string {
  if (!str || str.length <= lead + tail) return str || '';
  return `${str.substring(0, lead)}...${str.substring(str.length - tail)}`;
}
