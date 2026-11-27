const DAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const DAYS_FULL = [
  'Воскресенье',
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
];

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: string, delta: number): string {
  const d = parseISODate(dateStr);
  d.setDate(d.getDate() + delta);
  return toISODate(d);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

/**
 * Returns 1..6 for Monday..Saturday, or 7 for Sunday
 */
export function getDayOfWeek1to7(dateStr: string): number {
  const day = parseISODate(dateStr).getDay();
  return day === 0 ? 7 : day;
}

/**
 * Returns Monday..Saturday (6 days) for the week containing anchorDateStr
 */
export function getSchoolWeekDays(anchorDateStr: string): string[] {
  const dow = getDayOfWeek1to7(anchorDateStr);
  // If Sunday, show upcoming Monday..Saturday or current week's Mon..Sat;
  // showing Monday of that week (if Sunday -> next Monday) is super helpful for students!
  const mondayOffset = dow === 7 ? 1 : 1 - dow;
  const monday = addDays(anchorDateStr, mondayOffset);
  return Array.from({length: 6}, (_, i) => addDays(monday, i));
}

export function getShortDayName(dateStr: string): string {
  return DAYS_SHORT[parseISODate(dateStr).getDay()];
}

export function getFullDayName(dateStr: string): string {
  return DAYS_FULL[parseISODate(dateStr).getDay()];
}

export function getFullDayNameByNumber(dayOfWeek: number): string {
  if (dayOfWeek === 7) return DAYS_FULL[0];
  return DAYS_FULL[dayOfWeek] ?? '';
}

export function getShortDayNameByNumber(dayOfWeek: number): string {
  if (dayOfWeek === 7) return DAYS_SHORT[0];
  return DAYS_SHORT[dayOfWeek] ?? '';
}

export function formatRussianDate(dateStr: string): string {
  const d = parseISODate(dateStr);
  return `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]}`;
}

export function formatShortDate(dateStr: string): string {
  const d = parseISODate(dateStr);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function getRelativeDateLabel(dateStr: string): string | null {
  const today = getTodayISO();
  if (dateStr === today) return 'Сегодня';
  if (dateStr === addDays(today, 1)) return 'Завтра';
  if (dateStr === addDays(today, -1)) return 'Вчера';
  return null;
}

export function pluralizeRu(count: number, one: string, few: string, many: string): string {
  const abs = Math.abs(count) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (n1 > 1 && n1 < 5) return few;
  if (n1 === 1) return one;
  return many;
}
