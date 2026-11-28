/**
 * Returns start and end Date boundaries for the current local server day.
 */
export function getTodayRange(reference = new Date()): {
  start: Date;
  end: Date;
} {
  const start = new Date(reference);
  start.setHours(0, 0, 0, 0);

  const end = new Date(reference);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

/**
 * Returns start and end Date boundaries for the current calendar month.
 */
export function getCurrentMonthRange(reference = new Date()): {
  start: Date;
  end: Date;
} {
  const start = new Date(reference.getFullYear(), reference.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(
    reference.getFullYear(),
    reference.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );
  return { start, end };
}
