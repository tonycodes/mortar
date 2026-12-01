import {
  Popover as HeadlessPopover,
  PopoverButton,
  PopoverPanel,
} from "@headlessui/react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  addDays,
  addMonths,
  localToday,
  monthOf,
  toTime,
  weekdayIndex,
} from "./dates.js";
import { CalendarGlyph, ChevronLeft, ChevronRight } from "./icons.js";
import {
  componentRoot,
  cx,
  FieldFeedback,
  RequiredMark,
  useField,
} from "./internal.js";
import { Button } from "./primitives.js";

/** A date range as YYYY-MM-DD strings; `start` is on or before `end`. */
export type DateRange = { start: string; end: string };

/** Shared props of DatePicker and DateRangePicker. */
interface PickerBase {
  label: string;
  /** Under the field, e.g. the expected range of dates. */
  hint?: string;
  /** Marks the field invalid; the message is announced when it appears. */
  error?: string;
  /** Marks the label; validate a missing date yourself and pass `error`. */
  required?: boolean;
  disabled?: boolean;
  /** The trigger button's id. */
  id?: string;
  /** On the field's root element. */
  className?: string;
  /** Earliest selectable date (YYYY-MM-DD). */
  min?: string;
  /** Latest selectable date (YYYY-MM-DD). */
  max?: string;
  /** Returns true for dates that cannot be chosen, such as fully booked days. */
  unavailable?: (date: string) => boolean;
  /** First day of the week: 0 Sunday or 1 Monday (default). */
  weekStart?: 0 | 1;
  /** BCP 47 locale for month, weekday and date names. Defaults to the browser's. */
  locale?: string;
  /** Trigger text when no date is chosen. */
  placeholder?: string;
}

const iso = /^\d{4}-\d{2}-\d{2}$/;
const valid = (date?: string): date is string => !!date && iso.test(date);
const clamp = (date: string, min?: string, max?: string) =>
  min && date < min ? min : max && date > max ? max : date;

function useFormats(locale?: string) {
  return useMemo(() => {
    const make = (options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
    const full = make({
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const medium = make({ day: "numeric", month: "short", year: "numeric" });
    const month = make({ month: "long", year: "numeric" });
    const weekdayShort = make({ weekday: "short" });
    const weekdayLong = make({ weekday: "long" });
    const at = (date: string) => new Date(toTime(date));
    return {
      full: (date: string) => full.format(at(date)),
      medium: (date: string) => medium.format(at(date)),
      range: (range: DateRange) =>
        medium.formatRange(at(range.start), at(range.end)),
      month: (date: string) => month.format(at(date)),
      // 2023-01-01 was a Sunday.
      weekday: (index: number) => ({
        short: weekdayShort.format(at(addDays("2023-01-01", index))),
        long: weekdayLong.format(at(addDays("2023-01-01", index))),
      }),
    };
  }, [locale]);
}

/** How a day is selected. `anchor` is a range's start before its end is chosen. */
type Mark = "single" | "anchor" | "start" | "end" | "middle" | undefined;

/**
 * One month as a grid of days (WAI-ARIA date picker dialog pattern). Only the
 * focused day is in the tab order; arrows, Home/End and PageUp/PageDown
 * (with Shift for a year) move it, and Enter or Space chooses it.
 */
function MonthGrid({
  focused,
  setFocused,
  onPick,
  mark,
  min,
  max,
  unavailable,
  weekStart,
  formats,
}: {
  focused: string;
  setFocused: (date: string) => void;
  onPick: (date: string) => void;
  mark: (date: string) => Mark;
  min?: string;
  max?: string;
  unavailable?: (date: string) => boolean;
  weekStart: 0 | 1;
  formats: ReturnType<typeof useFormats>;
}) {
  const headingId = useId();
  const grid = useRef<HTMLTableElement>(null);
  const today = useMemo(localToday, []);
  const first = `${monthOf(focused)}-01`;
  const blocked = (date: string) =>
    (!!min && date < min) || (!!max && date > max) || !!unavailable?.(date);
  // Focus follows the focused day when the grid mounts (the panel opening)
  // and after keyboard moves in the grid. The month buttons keep focus.
  const follow = useRef(true);
  useEffect(() => {
    if (!follow.current) return;
    grid.current
      ?.querySelector<HTMLElement>(`[data-date="${focused}"]`)
      ?.focus();
  }, [focused]);
  const lead = weekdayIndex(first, weekStart);
  // The last day of the month is the day before the next month's first.
  const length = Number(addDays(addMonths(first, 1), -1).slice(8));
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length }, (_, i) => addDays(first, i)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) =>
    cells.slice(w * 7, w * 7 + 7),
  );
  // At min or max the month button is aria-disabled, not disabled, so it
  // keeps focus when a click reaches the limit.
  const atStart = !!min && monthOf(first) <= monthOf(min);
  const atEnd = !!max && monthOf(first) >= monthOf(max);
  const move = (date: string, focus: boolean) => {
    follow.current = focus;
    setFocused(clamp(date, min, max));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const column = weekdayIndex(focused, weekStart);
    const next: Record<string, () => string> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -column),
      End: () => addDays(focused, 6 - column),
      PageUp: () => addMonths(focused, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focused, e.shiftKey ? 12 : 1),
    };
    if (e.key in next) {
      e.preventDefault();
      move(next[e.key](), true);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!blocked(focused)) onPick(focused);
    }
  };
  return (
    <div className="m-date-picker-calendar">
      <div className="m-date-picker-head">
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon={<ChevronLeft />}
          aria-disabled={atStart || undefined}
          onClick={() => !atStart && move(addMonths(focused, -1), false)}
        >
          Previous month
        </Button>
        <p id={headingId} className="m-date-picker-month" aria-live="polite">
          {formats.month(first)}
        </p>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          icon={<ChevronRight />}
          aria-disabled={atEnd || undefined}
          onClick={() => !atEnd && move(addMonths(focused, 1), false)}
        >
          Next month
        </Button>
      </div>
      <table
        ref={grid}
        role="grid"
        className="m-date-picker-grid"
        aria-labelledby={headingId}
        onKeyDown={onKeyDown}
      >
        <thead>
          <tr>
            {Array.from({ length: 7 }, (_, i) => {
              const name = formats.weekday((i + weekStart) % 7);
              return (
                <th key={i} scope="col" abbr={name.long}>
                  {name.short}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, w) => (
            <tr key={w}>
              {week.map((date, d) => {
                if (!date) return <td key={d} role="gridcell" />;
                const state = mark(date);
                const off = blocked(date);
                const end =
                  state === "start" || state === "anchor"
                    ? ", start date"
                    : state === "end"
                      ? ", end date"
                      : "";
                return (
                  <td
                    key={date}
                    role="gridcell"
                    data-date={date}
                    data-range={
                      state === "start" || state === "end" || state === "middle"
                        ? state
                        : undefined
                    }
                    tabIndex={date === focused ? 0 : -1}
                    aria-selected={!!state}
                    aria-disabled={off || undefined}
                    aria-current={date === today ? "date" : undefined}
                    aria-label={formats.full(date) + end}
                    onClick={() => {
                      move(date, true);
                      if (!off) onPick(date);
                    }}
                  >
                    {Number(date.slice(8))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The field shell: label, trigger button, hidden inputs and feedback. */
function PickerField({
  component,
  base,
  text,
  empty,
  hidden,
  children,
}: {
  component: string;
  base: PickerBase;
  text: string;
  empty: boolean;
  hidden: ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const { label, hint, error, required, disabled, id, className } = base;
  const { fieldId, messageId, describedBy } = useField({ id, hint, error });
  const labelId = `${fieldId}-label`;
  const valueId = `${fieldId}-value`;
  return (
    <div
      className={cx("m-field m-date-picker", className)}
      {...componentRoot(component)}
    >
      <label id={labelId} htmlFor={fieldId}>
        {label}
        {required && <RequiredMark />}
      </label>
      <HeadlessPopover className="m-date-picker-popover">
        {({ close }) => (
          <>
            <PopoverButton
              id={fieldId}
              className="m-date-picker-trigger"
              disabled={disabled}
              aria-labelledby={`${labelId} ${valueId}`}
              aria-describedby={describedBy}
              aria-invalid={error ? true : undefined}
            >
              <span id={valueId} data-placeholder={empty || undefined}>
                {text}
              </span>
              <CalendarGlyph />
            </PopoverButton>
            <PopoverPanel
              anchor="bottom start"
              transition
              className="m-popover m-date-picker-panel"
              role="dialog"
              aria-label={label}
            >
              {children(() => close())}
            </PopoverPanel>
          </>
        )}
      </HeadlessPopover>
      {hidden}
      <FieldFeedback id={messageId} hint={hint} error={error} />
    </div>
  );
}

export function DatePicker({
  value,
  defaultValue,
  onChange,
  name,
  placeholder = "Select a date",
  weekStart = 1,
  ...base
}: PickerBase & {
  /** The chosen date as YYYY-MM-DD, or "" for none (controlled). */
  value?: string;
  /** The date chosen on first render (uncontrolled). */
  defaultValue?: string;
  /** Called with the chosen date (YYYY-MM-DD), or "" when cleared. */
  onChange?: (value: string) => void;
  /** Form field name; a hidden input submits the date as YYYY-MM-DD. */
  name?: string;
}) {
  const [internal, setInternal] = useState(defaultValue ?? "");
  const current = value ?? internal;
  const formats = useFormats(base.locale);
  const commit = (next: string) => {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };
  return (
    <PickerField
      component="DatePicker"
      base={{ ...base, placeholder, weekStart }}
      text={valid(current) ? formats.medium(current) : placeholder}
      empty={!valid(current)}
      hidden={name && <input type="hidden" name={name} value={current} />}
    >
      {(close) => (
        <SinglePanel
          initial={
            valid(current) ? current : clamp(localToday(), base.min, base.max)
          }
          selected={current}
          onPick={(date) => {
            commit(date);
            close();
          }}
          onClear={
            !base.required && valid(current)
              ? () => {
                  commit("");
                  close();
                }
              : undefined
          }
          base={{ ...base, weekStart }}
          formats={formats}
        />
      )}
    </PickerField>
  );
}

function SinglePanel({
  initial,
  selected,
  onPick,
  onClear,
  base,
  formats,
}: {
  initial: string;
  selected: string;
  onPick: (date: string) => void;
  onClear?: () => void;
  base: PickerBase & { weekStart: 0 | 1 };
  formats: ReturnType<typeof useFormats>;
}) {
  const [focused, setFocused] = useState(initial);
  return (
    <>
      <MonthGrid
        focused={focused}
        setFocused={setFocused}
        onPick={onPick}
        mark={(date) => (date === selected ? "single" : undefined)}
        min={base.min}
        max={base.max}
        unavailable={base.unavailable}
        weekStart={base.weekStart}
        formats={formats}
      />
      {onClear && (
        <div className="m-date-picker-foot">
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear
          </Button>
        </div>
      )}
    </>
  );
}

export function DateRangePicker({
  value,
  defaultValue,
  onChange,
  startName,
  endName,
  presets,
  placeholder = "Select dates",
  weekStart = 1,
  ...base
}: PickerBase & {
  /** The chosen range (controlled). Empty strings mean no range. */
  value?: DateRange;
  /** The range chosen on first render (uncontrolled). */
  defaultValue?: DateRange;
  /** Called with the range once both ends are chosen, or empty strings when cleared. */
  onChange?: (value: DateRange) => void;
  /** Form field name for the start date (a hidden input, YYYY-MM-DD). */
  startName?: string;
  /** Form field name for the end date (a hidden input, YYYY-MM-DD). */
  endName?: string;
  /** Shortcuts shown above the calendar, such as "Last 7 days" for a dashboard filter. */
  presets?: { label: string; value: DateRange }[];
}) {
  const none = { start: "", end: "" };
  const [internal, setInternal] = useState<DateRange>(defaultValue ?? none);
  const current = value ?? internal;
  const chosen = valid(current.start) && valid(current.end);
  const formats = useFormats(base.locale);
  const commit = (next: DateRange) => {
    if (value === undefined) setInternal(next);
    onChange?.(next);
  };
  return (
    <PickerField
      component="DateRangePicker"
      base={{ ...base, placeholder, weekStart }}
      text={chosen ? formats.range(current) : placeholder}
      empty={!chosen}
      hidden={
        <>
          {startName && (
            <input type="hidden" name={startName} value={current.start} />
          )}
          {endName && (
            <input type="hidden" name={endName} value={current.end} />
          )}
        </>
      }
    >
      {(close) => (
        <RangePanel
          initial={chosen ? current : none}
          presets={presets}
          onCommit={(range) => {
            commit(range);
            close();
          }}
          onClear={
            !base.required && chosen
              ? () => {
                  commit(none);
                  close();
                }
              : undefined
          }
          base={{ ...base, weekStart }}
          formats={formats}
        />
      )}
    </PickerField>
  );
}

function RangePanel({
  initial,
  presets,
  onCommit,
  onClear,
  base,
  formats,
}: {
  initial: DateRange;
  presets?: { label: string; value: DateRange }[];
  onCommit: (range: DateRange) => void;
  onClear?: () => void;
  base: PickerBase & { weekStart: 0 | 1 };
  formats: ReturnType<typeof useFormats>;
}) {
  // The range being chosen: a start alone until the end is picked.
  const [draft, setDraft] = useState(initial);
  const [focused, setFocused] = useState(
    valid(initial.start)
      ? initial.start
      : clamp(localToday(), base.min, base.max),
  );
  const choosingEnd = valid(draft.start) && !valid(draft.end);
  const pick = (date: string) => {
    if (!choosingEnd) return setDraft({ start: date, end: "" });
    const [start, end] =
      date < draft.start ? [date, draft.start] : [draft.start, date];
    onCommit({ start, end });
  };
  const mark = (date: string): Mark => {
    if (!valid(draft.start)) return undefined;
    if (!valid(draft.end)) return date === draft.start ? "anchor" : undefined;
    if (date === draft.start) return "start";
    if (date === draft.end) return "end";
    return date > draft.start && date < draft.end ? "middle" : undefined;
  };
  return (
    <>
      {presets && presets.length > 0 && (
        <div
          className="m-date-picker-presets"
          role="group"
          aria-label="Presets"
        >
          {presets.map((preset) => (
            <Button
              key={preset.label}
              variant="secondary"
              size="sm"
              onClick={() => onCommit(preset.value)}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      )}
      <MonthGrid
        focused={focused}
        setFocused={setFocused}
        onPick={pick}
        mark={mark}
        min={base.min}
        max={base.max}
        unavailable={base.unavailable}
        weekStart={base.weekStart}
        formats={formats}
      />
      <div className="m-date-picker-foot">
        <p role="status">
          {choosingEnd
            ? `Start ${formats.medium(draft.start)}. Choose the end date.`
            : "Choose the start date."}
        </p>
        {onClear && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear
          </Button>
        )}
      </div>
    </>
  );
}
