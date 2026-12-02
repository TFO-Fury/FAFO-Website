export function startOfMonth(d: Date): Date {
  const r = new Date(d);
  r.setDate(1);
  r.setHours(0, 0, 0, 0);
  return r;
}

// Analytics time filter, from the `days` query param:
//   days=0  -> this calendar month so far
//   days=-1 -> the previous calendar month (1st up to, not including, this month's 1st)
//   days=-2 -> this calendar year so far (since Jan 1)
//   days=N  -> the trailing N days
// `end` is null when the range runs up to now.
export function analyticsRange(daysParam: string | undefined): { start: Date; end: Date | null } {
  const now = new Date();
  if (daysParam === '0') return { start: startOfMonth(now), end: null };
  if (daysParam === '-2') return { start: new Date(now.getFullYear(), 0, 1), end: null };
  if (daysParam === '-1') {
    const end = startOfMonth(now);
    const start = new Date(end);
    start.setMonth(start.getMonth() - 1);
    return { start, end };
  }
  const n = parseInt(daysParam || '', 10);
  const start = new Date(now);
  start.setDate(start.getDate() - (n > 0 ? n : 30));
  return { start, end: null };
}
