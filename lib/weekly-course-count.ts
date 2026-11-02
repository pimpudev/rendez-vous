import { addDays, differenceInCalendarDays, format, isAfter, isBefore, parseISO, startOfDay } from "date-fns";

const weekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];

export function getWeeklyCoursesRemaining(
  schedule: string,
  startsOn: string | null,
  endsOn: string | null,
  now = new Date(),
): number | null {
  if (!startsOn || !endsOn) return null;

  const weekday = weekdays.findIndex((day) => schedule.startsWith(`${day} `));
  const times = Array.from(schedule.matchAll(/(\d{1,2})(?::([0-5]\d)|\s*h(?:\s*([0-5]?\d))?)/gi));
  if (weekday < 0 || times.length < 1) return null;

  const startTime = Number(times[0][1]) * 60 + Number(times[0][2] ?? times[0][3] ?? 0);
  const startDate = parseISO(startsOn);
  const endDate = parseISO(endsOn);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || isAfter(startDate, endDate)) return null;

  const firstPossibleDate = isBefore(startDate, startOfDay(now)) ? startOfDay(now) : startDate;
  const currentWeekday = (firstPossibleDate.getDay() + 6) % 7;
  let firstSession = addDays(firstPossibleDate, (weekday - currentWeekday + 7) % 7);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  if (format(firstSession, "yyyy-MM-dd") === format(now, "yyyy-MM-dd") && startTime < nowMinutes) {
    firstSession = addDays(firstSession, 7);
  }

  if (isAfter(firstSession, endDate)) return 0;
  return Math.floor(differenceInCalendarDays(endDate, firstSession) / 7) + 1;
}