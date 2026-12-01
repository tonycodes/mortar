import { useId, useMemo, type ReactNode } from "react";
import {
  componentRoot,
  cx,
  FieldFeedback,
  RequiredMark,
  useField,
} from "./internal.js";
import { Skeleton } from "./skeleton.js";

export interface TimeSlot {
  /** The time as HH:MM on a 24-hour clock, e.g. "09:30" or "14:00". */
  value: string;
  /** Shown instead of the time formatted for the locale. */
  label?: string;
  /** Booked or otherwise unavailable: shown, but can't be chosen. */
  disabled?: boolean;
}

/**
 * Times to choose from for a booking, such as the free slots on the day a
 * DatePicker chose: a group of native radios laid out as a grid of times.
 */
export function TimeSlots({
  label,
  slots,
  value,
  onChange,
  locale,
  name,
  loading = false,
  empty = { title: "No times available" },
  hint,
  error,
  required,
  disabled,
  id,
  className,
}: {
  /** The question, shown as the group's legend, such as "Choose a time". */
  label: string;
  slots: TimeSlot[];
  /** The chosen slot's value (HH:MM), or "" for none. */
  value: string;
  onChange: (value: string) => void;
  /** BCP 47 locale for the times, which sets a 12- or 24-hour clock. Defaults to the browser's. */
  locale?: string;
  /** Form field name; the chosen HH:MM is submitted. */
  name?: string;
  /** Slots are being fetched, e.g. for a date just chosen: placeholders show and "Loading times…" is announced. */
  loading?: boolean;
  /** Shown and announced when there are no slots. */
  empty?: { title: string; description?: string; action?: ReactNode };
  /** Help under the legend, announced as the group's description. */
  hint?: string;
  /** Marks the group invalid: the message under the legend is announced when it appears and describes the group. */
  error?: string;
  /** Marks the times required and adds a decorative marker to the legend. */
  required?: boolean;
  disabled?: boolean;
  /** On the fieldset, e.g. the target of an ErrorSummary link. */
  id?: string;
  className?: string;
}) {
  const { messageId, describedBy } = useField({ id, hint, error });
  const generated = useId();
  const format = useMemo(() => {
    const time = new Intl.DateTimeFormat(locale, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    });
    return (hhmm: string) => {
      const [h, m] = hhmm.split(":").map(Number);
      return time.format(new Date(Date.UTC(2000, 0, 1, h, m)));
    };
  }, [locale]);
  const nothing = !loading && slots.length === 0;
  return (
    <fieldset
      {...componentRoot("TimeSlots")}
      className={cx("m-time-slots", className)}
      id={id}
      disabled={disabled}
      aria-describedby={describedBy}
      aria-busy={loading || undefined}
      data-invalid={error ? true : undefined}
    >
      <legend>
        {label}
        {required && <RequiredMark />}
      </legend>
      <FieldFeedback id={messageId} hint={hint} error={error} />
      {/* Mounted from the start, so loading and "no times" are announced. */}
      <p role="status" className={nothing ? "m-time-slots-empty" : "m-sr-only"}>
        {loading ? (
          "Loading times…"
        ) : nothing ? (
          <>
            {empty.title}
            {empty.description && <span> {empty.description}</span>}
          </>
        ) : null}
      </p>
      {nothing && empty.action}
      {loading ? (
        <div className="m-time-slots-grid" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton
              key={i}
              variant="block"
              height="var(--m-control)"
              label=""
            />
          ))}
        </div>
      ) : (
        slots.length > 0 && (
          <div className="m-time-slots-grid">
            {slots.map((slot) => (
              <label
                key={slot.value}
                className="m-time-slot"
                data-unavailable={slot.disabled || undefined}
              >
                <input
                  type="radio"
                  className="m-sr-only"
                  name={name ?? generated}
                  value={slot.value}
                  checked={value === slot.value}
                  disabled={slot.disabled}
                  required={required}
                  aria-invalid={error ? true : undefined}
                  onChange={() => onChange(slot.value)}
                />
                <span>{slot.label ?? format(slot.value)}</span>
                {slot.disabled && (
                  <span className="m-sr-only">, unavailable</span>
                )}
              </label>
            ))}
          </div>
        )
      )}
    </fieldset>
  );
}
