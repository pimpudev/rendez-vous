"use client";

import { format, startOfWeek } from "date-fns";

const allWeekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const hourlySlots = Array.from({ length: 10 }, (_, index) => {
  const start = index + 10;
  return `${String(start).padStart(2, "0")}:00–${String(start + 1).padStart(2, "0")}:00`;
});

export type AvailabilityPeriod = { slot: string; starts_on: string | null; ends_on: string | null };
export type AvailabilityClosure = { id: string; slot: string; starts_on: string; ends_on: string };
export type PendingAvailabilityChange = { action: "open" | "close"; startsOn: string; endsOn: string };
export type PlannerIndividualCourse = {
  id: string;
  first_name: string;
  last_name: string;
  offer: string;
  scheduled_slot: string;
  scheduled_start_date: string | null;
  scheduled_end_date: string | null;
};
export type PlannerGroup = {
  id: string;
  offer: string;
  group_name: string;
  schedule_description: string;
  scheduled_slot: string | null;
  starts_on: string | null;
  ends_on: string | null;
};
type CalendarProps = {
  date: Date;
  availabilityPeriods: AvailabilityPeriod[];
  closures: AvailabilityClosure[];
  pendingChanges: Record<string, PendingAvailabilityChange>;
  individualCourses: PlannerIndividualCourse[];
  groups: PlannerGroup[];
  isSaving: boolean;
  onToggle: (slot: string, currentlyOpen: boolean, date: Date) => void;
};

type ScheduleInfo = { day: string; start: number; end: number };
type CellState = "individual" | "group" | "open" | "closed";

function weekdayForDate(date: Date) {
  return allWeekdays[(date.getDay() + 6) % 7];
}

function dateIsActive(date: Date, startsOn: string | null, endsOn: string | null, allowUnbounded = false) {
  if (!startsOn || !endsOn) return allowUnbounded && startsOn === null && endsOn === null;
  const dateValue = format(date, "yyyy-MM-dd");
  return dateValue >= startsOn && dateValue <= endsOn;
}

function parseSchedule(schedule: string | null): ScheduleInfo | null {
  if (!schedule) return null;
  const day = allWeekdays.find((weekday) => schedule.startsWith(`${weekday} `));
  if (!day) return null;
  const timePart = schedule.slice(day.length).trim();
  const times = timePart.match(/(\d{1,2})[:h](\d{2})|^(\d{1,2})$/gi);
  if (!times || times.length < 2) {
    const directTimes = timePart.match(/(\d{1,2})/g);
    if (!directTimes || directTimes.length < 2) return null;
    return {
      day,
      start: Number(directTimes[0]) * 60,
      end: Number(directTimes[1]) * 60,
    };
  }
  const toMinutes = (value: string) => {
    const match = value.match(/^(\d{1,2})(?:[:h](\d{2}))?/i);
    return match ? Number(match[1]) * 60 + Number(match[2] ?? 0) : 0;
  };
  return { day, start: toMinutes(times[0]), end: toMinutes(times[1]) };
}

function overlapsSlot(schedule: ScheduleInfo | null, date: Date, time: string) {
  if (!schedule || schedule.day !== weekdayForDate(date)) return false;
  const [slotStart, slotEnd] = time.split("–").map((value) => {
    const [hour, minute] = value.split(":").map(Number);
    return hour * 60 + minute;
  });
  return slotStart < schedule.end && slotEnd > schedule.start;
}

function groupUsesSlot(group: PlannerGroup, day: string, time: string, date: Date) {
  if (!dateIsActive(date, group.starts_on, group.ends_on)) return false;
  const slot = `${day} ${time}`;
  if (group.scheduled_slot === slot || group.schedule_description === slot) return true;
  return overlapsSlot(parseSchedule(group.scheduled_slot || group.schedule_description), date, time);
}

function getCellState(date: Date, time: string, props: CalendarProps): CellState {
  const day = weekdayForDate(date);
  const slot = `${day} ${time}`;
  if (props.individualCourses.some((course) => course.scheduled_slot === slot && dateIsActive(date, course.scheduled_start_date, course.scheduled_end_date))) return "individual";
  if (props.groups.some((group) => groupUsesSlot(group, day, time, date))) return "group";
  const availability = props.availabilityPeriods.find((item) => item.slot === slot);
  const dateValue = format(date, "yyyy-MM-dd");
  const pendingChange = props.pendingChanges[slot];
  if (pendingChange && dateValue >= pendingChange.startsOn && dateValue <= pendingChange.endsOn) {
    return pendingChange.action === "open" ? "open" : "closed";
  }
  if (props.closures.some((closure) => closure.slot === slot && dateValue >= closure.starts_on && dateValue <= closure.ends_on)) return "closed";
  return availability && dateIsActive(date, availability.starts_on, availability.ends_on, true) ? "open" : "closed";
}

export default function AnnualCalendar(props: CalendarProps) {
  const weekdays = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const weekStart = startOfWeek(props.date, { weekStartsOn: 1 });

  return (
    <div>
      <div className="overflow-x-auto pb-2">
          <table className="w-full min-w-[900px] border-separate border-spacing-1 text-center text-xs">
            <thead>
              <tr>
                <th scope="col" className="w-16 px-2 py-2 text-left font-semibold text-slate-600">Heure</th>
                {weekdays.map((day) => <th key={day} scope="col" className="px-2 py-2 font-semibold text-slate-800">{day}</th>)}
              </tr>
            </thead>
            <tbody>
              {hourlySlots.map((time, index) => (
                <tr key={time}>
                  <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-medium text-slate-600">{index + 10} h</th>
                  {weekdays.map((weekday, dayIndex) => {
                    const day = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + dayIndex);
                    const slot = `${weekday} ${time}`;
                    const state = getCellState(day, time, props);
                    const individual = props.individualCourses.find((course) => course.scheduled_slot === slot && dateIsActive(day, course.scheduled_start_date, course.scheduled_end_date));
                    const group = props.groups.find((item) => groupUsesSlot(item, weekday, time, day));
                    return (
                      <td key={slot} className="p-0">
                        {state === "individual" && individual ? (
                          <span title={`${individual.first_name} ${individual.last_name} · ${individual.offer}`} aria-label={`Créneau bloqué par un cours individuel : ${individual.first_name} ${individual.last_name}`} className="flex h-10 cursor-not-allowed items-center justify-center rounded-md border-2 border-amber-500 bg-amber-300 px-1 text-[10px] font-bold text-amber-950">Bloqué · Individuel</span>
                        ) : state === "group" && group ? (
                          <span title={`${group.group_name} · ${group.offer} · ${group.schedule_description}`} aria-label={`Créneau bloqué par le cours en groupe ${group.group_name}`} className="flex h-10 cursor-not-allowed items-center justify-center rounded-md border-2 border-sky-600 bg-sky-300 px-1 text-[10px] font-bold text-sky-950">Bloqué · {group.group_name}</span>
                        ) : (
                          <button
                            type="button"
                            aria-label={`${state === "open" ? "Fermer" : "Ouvrir"} ${slot}`}
                            aria-pressed={state === "open"}
                            disabled={props.isSaving}
                            onClick={() => props.onToggle(slot, state === "open", day)}
                            className={`h-10 w-full rounded-md border text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${slot in props.pendingChanges ? "ring-2 ring-red-400 ring-offset-1 " : ""}${state === "open" ? "border-emerald-700 bg-emerald-600 text-white" : "border-slate-400 bg-slate-300 text-slate-700 hover:border-slate-500 hover:bg-slate-400"}`}
                          >
                            {state === "open" ? "Ouvert" : "Fermé"}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
    </div>
  );
}