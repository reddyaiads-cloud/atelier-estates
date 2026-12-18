export interface RollingDayEntry {
  dateStr: string;
  dayNumber: number;
  weekdayShort: string;
  monthShort: string;
  year: number;
  isToday: boolean;
}

export function getLocalTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function buildRolling30Days(): RollingDayEntry[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  const days: RollingDayEntry[] = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const dayNum = String(d.getDate()).padStart(2, '0');
    days.push({
      dateStr: `${year}-${month}-${dayNum}`,
      dayNumber: d.getDate(),
      weekdayShort: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      monthShort: d.toLocaleDateString('en-IN', { month: 'short' }),
      year,
      isToday: i === 0,
    });
  }
  return days;
}
