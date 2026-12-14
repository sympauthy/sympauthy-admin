import { shallowRef } from 'vue'
import { requestedLocale } from '@/shared/i18n'

// Matches a trailing zone designator: `Z`, `+01:00` or `-0500`.
const ZONE_SUFFIX = /(Z|[+-]\d{2}:?\d{2})$/

/**
 * Reads a date and time the API sent.
 *
 * The API sends its timestamps in UTC and without a zone designator, so one is added before
 * parsing: a bare `2026-09-05T09:14:22` would otherwise be read as a local time and displayed hours
 * away from when it happened.
 */
function parseApiDate(dateStr: string): Date {
  return new Date(ZONE_SUFFIX.test(dateStr) ? dateStr : `${dateStr}Z`)
}

/** How a date is written: in ISO 8601 on a 24-hour clock, or in the format of the panel's language. */
export type DateFormat = 'iso' | 'language'

export interface DateDisplay {
  format: DateFormat
  /** A zone the platform knows, `UTC` among them, or `undefined` for the browser's. */
  timeZone?: string
}

// Read during a render, so a screen drawing a date is drawn again when the operator changes how.
const display = shallowRef<DateDisplay>({ format: 'iso' })

/** Writes every date from the next render on as [next] says. */
export function setDateDisplay(next: DateDisplay): void {
  display.value = next
}

function readDeviceTimeZone(): string {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone
}

// Building a formatter to learn the zone costs as much as the formatter a date is written with, so
// it is read once rather than per date, and again whenever the panel comes back into view: a device
// that travelled changes zone while nobody is looking at it.
let deviceTimeZone = readDeviceTimeZone()
document.addEventListener('visibilitychange', () => {
  deviceTimeZone = readDeviceTimeZone()
})

/** The zone the device is in. */
export function browserTimeZone(): string {
  return deviceTimeZone
}

/** Every zone the platform names, which is what a zone can be chosen among. */
export function timeZones(): string[] {
  return Intl.supportedValuesOf('timeZone')
}

/** Whether the platform can write a date in [zone]. */
export function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: zone })
    return true
  } catch {
    return false
  }
}

/** What a moment is written as: its day, its day and its time, or its time of day. */
export type DateParts = 'date' | 'dateTime' | 'time'

const ISO_PARTS: Record<DateParts, Intl.DateTimeFormatOptions> = {
  date: { year: 'numeric', month: '2-digit', day: '2-digit' },
  dateTime: {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  },
  time: { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }
}

// What `toLocaleDateString`, `toLocaleString` and `toLocaleTimeString` write when given no options,
// which is how the panel wrote every date before a format could be chosen.
const LANGUAGE_PARTS: Record<DateParts, Intl.DateTimeFormatOptions> = {
  date: { year: 'numeric', month: 'numeric', day: 'numeric' },
  dateTime: {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric'
  },
  time: { hour: 'numeric', minute: 'numeric', second: 'numeric' }
}

// A formatter is costly to build and a table draws a date per row, so each is built once.
const formatters = new Map<string, Intl.DateTimeFormat>()

function formatter(locale: string, parts: DateParts, format: DateFormat, timeZone?: string) {
  const key = [locale, parts, format, timeZone].join('|')
  let built = formatters.get(key)
  if (built === undefined) {
    const options = format === 'iso' ? ISO_PARTS[parts] : LANGUAGE_PARTS[parts]
    built = new Intl.DateTimeFormat(locale, { ...options, timeZone })
    formatters.set(key, built)
  }
  return built
}

/**
 * Writes the parts as ISO 8601 does, `2026-11-11 14:03`, and a time alone `14:03:12`: a time is
 * read beside the others of its day, which one minute does not tell apart. The parts are read from
 * a formatter rather than from the `Date`, since only a formatter knows the date in a zone other
 * than the browser's.
 */
function formatIso(date: Date, parts: DateParts, timeZone?: string): string {
  const values: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {}
  for (const part of formatter('en-US', parts, 'iso', timeZone).formatToParts(date)) {
    values[part.type] = part.value
  }
  const day = `${values.year}-${values.month}-${values.day}`
  const time = `${values.hour}:${values.minute}`
  return parts === 'date' ? day : parts === 'time' ? `${time}:${values.second}` : `${day} ${time}`
}

function formatParts(dateStr: string, parts: DateParts): string {
  return formatMoment(parseApiDate(dateStr), parts)
}

/**
 * Writes a moment the panel worked out itself, rather than one the API sent, in the operator's date
 * format and zone: as a day, a day and a time, or a time of day.
 */
export function formatMoment(date: Date, parts: DateParts): string {
  const { format, timeZone: chosen } = display.value
  // The browser's zone is named rather than left to the formatter, so a formatter built before the
  // device changed zone is never the one a date is written with after.
  const timeZone = chosen ?? browserTimeZone()
  const text =
    format === 'iso'
      ? formatIso(date, parts, timeZone)
      : formatter(requestedLocale(), parts, format, timeZone).format(date)
  // A time read in another zone than the device's would be taken for a local one, so it names the
  // zone it is in. A day alone names none: it is the line a time is read under, not a time.
  return parts !== 'date' && timeZone !== browserTimeZone() ? `${text} ${timeZone}` : text
}

/** Formats a date the API sent, in the operator's date format and zone. */
export function formatDate(dateStr: string): string {
  return formatParts(dateStr, 'date')
}

/**
 * Formats a date and a time the API sent, in the operator's date format and zone. Use it where the
 * day alone says nothing — a list of what is happening right now, rather than of what a record holds.
 */
export function formatDateTime(dateStr: string): string {
  return formatParts(dateStr, 'dateTime')
}

/** Formats the time of day of a date the API sent, in the operator's date format and zone. */
export function formatTime(dateStr: string): string {
  return formatParts(dateStr, 'time')
}

/** Orders two dates the API sent, the earlier first, whatever zone designator each carries. */
export function compareApiDates(a: string, b: string): number {
  return parseApiDate(a).getTime() - parseApiDate(b).getTime()
}

/**
 * A date the API sent, as the ISO string a `<time datetime>` reads. The API's own string carries no
 * zone designator, which that attribute would read as a local time.
 */
export function isoDateTime(dateStr: string): string {
  return parseApiDate(dateStr).toISOString()
}

/**
 * A moment as the API reads a date and time it is sent: in UTC, without a zone designator, to the
 * second. The API refuses one carrying a zone.
 */
export function toApiDateTime(date: Date): string {
  return date.toISOString().slice(0, 19)
}

/**
 * A moment as the API reads a date and time, to the millisecond, for a bound that has to hold every
 * timestamp the server wrote up to it: the server keeps the fraction of a second.
 */
export function toApiInstant(date: Date): string {
  return date.toISOString().slice(0, 23)
}

// An ISO 8601 duration in days, hours, minutes and seconds, as the API writes one: `P90D`,
// `PT36H`, `PT1.5S`. The API never writes years, months or weeks, whose length depends on the date.
const ISO_DURATION = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/

/**
 * How many seconds an ISO 8601 duration the API sent lasts, or `undefined` for one written in
 * another form than days, hours, minutes and seconds.
 */
export function isoDurationSeconds(duration: string): number | undefined {
  const match = ISO_DURATION.exec(duration)
  // The pattern's parts are all optional, so it also matches a `P` or a `T` naming no length.
  if (!match || duration === 'P' || duration.endsWith('T')) {
    return undefined
  }
  const [days, hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0))
  return ((days * 24 + hours) * 60 + minutes) * 60 + seconds
}

/** How long from now until a date the API sent, in milliseconds: negative once it has passed. */
export function millisecondsUntil(dateStr: string): number {
  return parseApiDate(dateStr).getTime() - Date.now()
}

/** The zone the panel writes dates in: the one the operator chose, or the device's. */
export function displayTimeZone(): string {
  return display.value.timeZone ?? browserTimeZone()
}

/** The day [date] falls on in [timeZone], written `YYYY-MM-DD`, as a date input reads and writes it. */
export function dayIn(date: Date, timeZone: string): string {
  return formatIso(date, 'date', timeZone)
}

/** The day after [day], both written `YYYY-MM-DD`. */
export function dayAfter(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, date + 1)).toISOString().slice(0, 10)
}

/**
 * The formatter reading a moment's wall clock in [timeZone] to the second, held in the cache every
 * other formatter is, under a key no date format uses.
 */
function wallClockFormatter(timeZone: string): Intl.DateTimeFormat {
  const key = ['en-US', 'wallClock', timeZone].join('|')
  let built = formatters.get(key)
  if (built === undefined) {
    built = new Intl.DateTimeFormat('en-US', { ...ISO_PARTS.dateTime, second: '2-digit', timeZone })
    formatters.set(key, built)
  }
  return built
}

/** How far ahead of UTC the clock of [timeZone] is at [date], in milliseconds. */
function zoneOffset(date: Date, timeZone: string): number {
  const values: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {}
  const parts = wallClockFormatter(timeZone).formatToParts(date)
  for (const part of parts) {
    values[part.type] = Number(part.value)
  }
  const wall = Date.UTC(
    values.year ?? 0,
    (values.month ?? 1) - 1,
    values.day ?? 1,
    values.hour ?? 0,
    values.minute ?? 0,
    values.second ?? 0
  )
  return wall - (date.getTime() - date.getMilliseconds())
}

/** The moment the clocks of [timeZone] read [wall], a time written as if it were UTC's. */
function fromWallClock(wall: number, timeZone: string): Date {
  // The offset is read again at the moment the first reading gives, so that a time on a day whose
  // clocks change — the end of summer time — takes the offset in force at that time, not at the
  // day's start.
  const first = wall - zoneOffset(new Date(wall), timeZone)
  return new Date(wall - zoneOffset(new Date(first), timeZone))
}

/** The last second of [day], written `YYYY-MM-DD`, on the clocks of [timeZone]. */
export function endOfDay(day: string, timeZone: string): Date {
  const [year, month, date] = day.split('-').map(Number)
  return fromWallClock(Date.UTC(year, month - 1, date, 23, 59, 59), timeZone)
}

// A date and a time with no zone, as a `datetime-local` input writes one: `2026-12-14T10:00`, with
// its seconds where they were typed.
const WALL_CLOCK = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/

/**
 * The moment the clocks of [timeZone] read [value], a date and a time with no zone as an input
 * writes one, or `undefined` where [value] is not one.
 */
export function wallClockIn(value: string, timeZone: string): Date | undefined {
  const match = WALL_CLOCK.exec(value)
  if (!match) {
    return undefined
  }
  const [year, month, date, hour, minute, second] = match.slice(1).map((part) => Number(part ?? 0))
  return fromWallClock(Date.UTC(year, month - 1, date, hour, minute, second), timeZone)
}
