/**
 * The app runs on sample data, so its "today" is pinned to the day the sample data describes.
 * When a real backend arrives, replace these two constants with the device clock.
 */
export const TODAY = '2026-12-30'
export const NOW = '09:40'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const parse = (iso: string) => new Date(iso + 'T00:00:00Z')
export const addDays = (iso: string, n: number) => new Date(parse(iso).getTime() + n * 864e5).toISOString().slice(0, 10)
/** Monday is 0. */
export const weekdayIndex = (iso: string) => (parse(iso).getUTCDay() + 6) % 7
export const weekday = (iso: string) => WEEKDAYS[weekdayIndex(iso)]
export const dayNumber = (iso: string) => Number(iso.slice(8))
export const monthName = (iso: string) => MONTHS[Number(iso.slice(5, 7)) - 1]
export const longDate = (iso: string) => `${dayNumber(iso)} ${monthName(iso)}`
export const shortDate = (iso: string) => `${dayNumber(iso)} ${monthName(iso).slice(0, 3)}`
export const weekStart = (iso: string) => addDays(iso, -weekdayIndex(iso))
export const weekDates = (iso: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(iso), i))
export const weekRange = (iso: string) => `${longDate(weekStart(iso))} to ${longDate(addDays(weekStart(iso), 6))}`

export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))
/** Seconds as m:ss. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

/** "Today", "Yesterday", a weekday within the last week, otherwise "2 Dec". */
export function relativeDay(iso: string) {
  if (iso === TODAY) return 'Today'
  if (iso === addDays(TODAY, 1)) return 'Tomorrow'
  if (iso === addDays(TODAY, -1)) return 'Yesterday'
  if (iso < TODAY && iso > addDays(TODAY, -7)) return weekday(iso).slice(0, 3)
  return shortDate(iso)
}
