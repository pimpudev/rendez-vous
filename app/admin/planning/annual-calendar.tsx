"use client";

import { addMonths, addWeeks, addYears, eachDayOfInterval, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subMonths, subWeeks, subYears } from "date-fns";
import { fr } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
export type CalendarView = "week" | "month" | "year";

type CalendarProps = {
  date: Date;
  view: CalendarView;
  onDateChange: (date: Date) => void;
  onViewChange: (view: CalendarView) => void;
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
  const times = Array.from(schedule.matchAll(/(\d{1,2})(?::([0-5]\d)|\s*h(?:\s*([0-5]?\d))?)/gi));
  if (times.length < 2) return null;
  const toMinutes = (match: RegExpMatchArray) => Number(match[1]) * 60 + Number(match[2] ?? match[3] ?? 0);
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

function getCellState(date: Date, time: string, props: CalendarProps): CellState {
  const day = weekdayForDate(date);
  const slot = `${day} ${time}`;
  if (props.individualCourses.some((course) => course.scheduled_slot === slot && dateIsActive(date, course.scheduled_start_date, course.scheduled_end_date))) return "individual";
  if (props.groups.some((group) => overlapsSlot(parseSchedule(group.scheduled_slot || group.schedule_description), date, time) && dateIsActive(date, group.starts_on, group.ends_on))) return "group";
  const availability = props.availabilityPeriods.find((item) => item.slot === slot);
  const dateValue = format(date, "yyyy-MM-dd");
  const pendingChange = props.pendingChanges[slot];
  if (pendingChange && dateValue >= pendingChange.startsOn && dateValue <= pendingChange.endsOn) {
    return pendingChange.action === "open" ? "open" : "closed";
  }
  if (props.closures.some((closure) => closure.slot === slot && dateValue >= closure.starts_on && dateValue <= closure.ends_on)) return "closed";
  return availability && dateIsActive(date, availability.starts_on, availability.ends_on, true) ? "open" : "closed";
}

function getDayStates(date: Date, props: CalendarProps) {
  const states = new Set<CellState>();
  for (const time of hourlySlots) {
    const state = getCellState(date, time, props);
    if (state !== "closed") states.add(state);
  }
  return states;
}

function StateMarkers({ states }: { states: Set<CellState> }) {
  return (
    <span className="mt-1 flex min-h-2 items-center gap-1" aria-label={[...states].join(", ")}>
      {states.has("individual") && <span title="Cours individuel réservé" className="h-2 w-2 rounded-full bg-amber-400" />}
      {states.has("group") && <span title="Cours en groupe réservé" className="h-2 w-2 rounded-full bg-sky-500" />}
      {states.has("open") && <span title="Créneau ouvert" className="h-2 w-2 rounded-full bg-emerald-500" />}
    </span>
  );
}

function MonthCalendar({
  month,
  props,
  compact = false,
  onSelectDay,
  onSelectMonth,
}: {
  month: Date;
  props: CalendarProps;
  compact?: boolean;
  onSelectDay: (date: Date) => void;
  onSelectMonth: (date: Date) => void;
}) {
  const firstDay = startOfWeek(startOfMonth(month), { weekStartsOn: 1 });
  const lastDay = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: firstDay, end: lastDay });

  return (
    <section className={compact ? "min-w-0" : "min-w-[700px]"}>
      {compact ? (
        <button type="button" onClick={() => onSelectMonth(month)} className="mb-2 text-sm font-bold capitalize text-slate-900 hover:text-red-700">
          {format(month, "LLLL yyyy", { locale: fr })}
        </button>
      ) : (
        <h4 className="mb-4 text-lg font-bold capitalize text-slate-900">{format(month, "LLLL yyyy", { locale: fr })}</h4>
      )}
      <div className="grid grid-cols-7 gap-px text-center">
        {allWeekdays.map((day, index) => (
          <div key={`${day}-${index}`} className={`${compact ? "py-1 text-[9px]" : "py-2 text-xs"} font-semibold text-slate-500`}>
            {compact ? day.slice(0, 1) : day.slice(0, 3)}
          </div>
        ))}
        {days.map((day) => {
          const inMonth = day.getMonth() === month.getMonth();
          const states = getDayStates(day, props);
          return inMonth ? (
            <button
              key={day.toISOString()}
              type="button"
              aria-label={`${format(day, "EEEE d MMMM yyyy", { locale: fr })}${states.size ? ` : ${[...states].join(", ")}` : ""}`}
              onClick={() => onSelectDay(day)}
              className={`${compact ? "min-h-8 px-0.5 py-1 text-[10px]" : "min-h-20 px-2 py-2 text-sm"} rounded text-left text-slate-800 transition hover:bg-slate-100`}
            >
              <span className={states.size ? "font-bold" : ""}>{format(day, "d")}</span>
              <StateMarkers states={states} />
            </button>
          ) : <span key={day.toISOString()} className={compact ? "min-h-8" : "min-h-20"} />;
        })}
      </div>
    </section>
  );
}

export default function AnnualCalendar(props: CalendarProps) {
  const weekStart = startOfWeek(props.date, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, index) => new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + index));
  const heading = props.view === "week"
    ? `${format(weekDays[0], "d MMM", { locale: fr })} – ${format(weekDays[6], "d MMM yyyy", { locale: fr })}`
    : props.view === "month"
      ? format(props.date, "LLLL yyyy", { locale: fr })
      : format(props.date, "yyyy");

  function moveDate(direction: -1 | 1) {
    if (props.view === "week") props.onDateChange(direction === 1 ? addWeeks(props.date, 1) : subWeeks(props.date, 1));
    if (props.view === "month") props.onDateChange(direction === 1 ? addMonths(props.date, 1) : subMonths(props.date, 1));
    if (props.view === "year") props.onDateChange(direction === 1 ? addYears(props.date, 1) : subYears(props.date, 1));
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Période précédente" onClick={() => moveDate(-1)} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"><ChevronLeft size={18} /></button>
          <h3 className="min-w-40 text-center text-base font-bold capitalize text-slate-900">{heading}</h3>
          <button type="button" aria-label="Période suivante" onClick={() => moveDate(1)} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"><ChevronRight size={18} /></button>
          <button type="button" onClick={() => props.onDateChange(new Date())} className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Aujourd’hui</button>
        </div>
        <div role="tablist" aria-label="Vue du planning" className="inline-flex rounded-lg border border-slate-300 bg-slate-50 p-1">
          {(["week", "month", "year"] as const).map((view) => (
            <button key={view} type="button" role="tab" aria-selected={props.view === view} onClick={() => props.onViewChange(view)} className={`min-h-8 rounded-md px-3 text-sm font-semibold capitalize ${props.view === view ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
              {view === "week" ? "Semaine" : view === "month" ? "Mois" : "Année"}
            </button>
          ))}
        </div>
      </div>

      {props.view === "week" && (
        <div className="overflow-x-auto pb-2">
          <table className="w-full min-w-[900px] border-separate border-spacing-1 text-center text-xs">
            <thead>
              <tr>
                <th scope="col" className="w-16 px-2 py-2 text-left font-semibold text-slate-600">Heure</th>
                {weekDays.map((day) => <th key={day.toISOString()} scope="col" className="px-2 py-2 font-semibold capitalize text-slate-800">{format(day, "EEEE d MMM", { locale: fr })}</th>)}
              </tr>
            </thead>
            <tbody>
              {hourlySlots.map((time, index) => (
                <tr key={time}>
                  <th scope="row" className="whitespace-nowrap px-2 py-1 text-left font-medium text-slate-600">{index + 10} h</th>
                  {weekDays.map((day) => {
                    const slot = `${weekdayForDate(day)} ${time}`;
                    const state = getCellState(day, time, props);
                    const individual = props.individualCourses.find((course) => course.scheduled_slot === slot && dateIsActive(day, course.scheduled_start_date, course.scheduled_end_date));
                    const group = props.groups.find((item) => overlapsSlot(parseSchedule(item.scheduled_slot || item.schedule_description), day, time) && dateIsActive(day, item.starts_on, item.ends_on));
                    return (
                      <td key={slot} className="p-0">
                        {state === "individual" && individual ? (
                          <span title={`${individual.first_name} ${individual.last_name} · ${individual.offer}`} className="flex h-10 items-center justify-center rounded-md border border-amber-300 bg-amber-100 px-1 text-[10px] font-bold text-amber-900">Individuel</span>
                        ) : state === "group" && group ? (
                          <span title={`${group.group_name} · ${group.offer} · ${group.schedule_description}`} className="flex h-10 items-center justify-center rounded-md border border-sky-500 bg-sky-100 px-1 text-[10px] font-bold text-sky-900">{group.group_name}</span>
                        ) : (
                          <button
                            type="button"
                            aria-label={`${state === "open" ? "Fermer" : "Ouvrir"} ${slot}`}
                            aria-pressed={state === "open"}
                            disabled={props.isSaving}
                            onClick={() => props.onToggle(slot, state === "open", day)}
                            className={`h-10 w-full rounded-md border text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${slot in props.pendingChanges ? "ring-2 ring-red-400 ring-offset-1 " : ""}${state === "open" ? "border-emerald-700 bg-emerald-600 text-white" : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-400 hover:bg-slate-100"}`}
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
      )}

      {props.view === "month" && (
        <div className="overflow-x-auto pb-2">
          <MonthCalendar month={startOfMonth(props.date)} props={props} onSelectDay={(date) => { props.onDateChange(date); props.onViewChange("week"); }} onSelectMonth={() => undefined} />
        </div>
      )}

      {props.view === "year" && (
        <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 12 }, (_, index) => addMonths(new Date(props.date.getFullYear(), 0, 1), index)).map((month) => (
            <MonthCalendar key={month.toISOString()} month={month} props={props} compact onSelectDay={(date) => { props.onDateChange(date); props.onViewChange("week"); }} onSelectMonth={(date) => { props.onDateChange(date); props.onViewChange("month"); }} />
          ))}
        </div>
      )}
    </div>
  );
}