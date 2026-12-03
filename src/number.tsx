import { useRef, useState, type KeyboardEvent } from "react";
import {
  componentRoot,
  cx,
  FieldFeedback,
  RequiredMark,
  useField,
} from "./internal.js";

/** Decimal places in a step, so 0.1 + 0.2 stays 0.3. */
const places = (step: number) => (String(step).split(".")[1] ?? "").length;

/**
 * A number field with − and + buttons, for quantities, seats and limits. It is
 * a spin button (WAI-ARIA): Up and Down change it by `step`, Page Up and Page
 * Down by ten steps, Home and End go to `min` and `max`, and typed text is
 * clamped and snapped to a step when the field is left or Enter is pressed.
 */
export function NumberInput({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  prefix,
  suffix,
  name,
  hint,
  error,
  required,
  disabled,
  id,
  className,
}: {
  label: string;
  value: number;
  /** Called with the new number, already clamped to min and max and snapped to a step. */
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Amount each button press or arrow key changes the value by (default 1). */
  step?: number;
  /** Static text before the number, such as a currency symbol. */
  prefix?: string;
  /** Static text after the number, such as a unit ("seats", "GB"). It is also read with the value. */
  suffix?: string;
  /** Form field name; the number is submitted. */
  name?: string;
  hint?: string;
  /** Marks the field invalid; the message is announced when it appears. */
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** The input's id. */
  id?: string;
  /** On the field's root element. */
  className?: string;
}) {
  const { fieldId, messageId, describedBy } = useField({ id, hint, error });
  const input = useRef<HTMLInputElement>(null);
  // Text being typed; null shows the value itself.
  const [draft, setDraft] = useState<string | null>(null);
  const decimals = places(step);
  const fit = (n: number) => {
    const base = min ?? 0;
    let next = base + Math.round((n - base) / step) * step;
    if (min !== undefined) next = Math.max(min, next);
    if (max !== undefined) next = Math.min(max, next);
    return Number(next.toFixed(decimals));
  };
  const set = (n: number) => {
    const next = fit(n);
    setDraft(null);
    if (next !== value) onChange(next);
  };
  const commit = () => {
    if (draft === null) return;
    const parsed = Number(draft.trim());
    // Empty or unreadable text goes back to the value.
    if (draft.trim() === "" || Number.isNaN(parsed)) setDraft(null);
    else set(parsed);
  };
  // The number being typed, or the value when the text isn't a number.
  const typed = () => {
    const parsed = Number(draft?.trim());
    return draft === null || draft.trim() === "" || Number.isNaN(parsed)
      ? value
      : parsed;
  };
  const atMin = min !== undefined && value <= min;
  const atMax = max !== undefined && value >= max;
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const current = fit(typed());
    const keys: Record<string, (() => number) | undefined> = {
      ArrowUp: () => current + step,
      ArrowDown: () => current - step,
      PageUp: () => current + step * 10,
      PageDown: () => current - step * 10,
      Home: min === undefined ? undefined : () => min,
      End: max === undefined ? undefined : () => max,
    };
    const next = keys[e.key];
    if (next) {
      e.preventDefault();
      set(next());
    } else if (e.key === "Enter") commit();
  };
  // The buttons keep focus on the input (a press doesn't move it), and at a
  // limit they are aria-disabled rather than disabled, so focus is never lost.
  const button = (direction: -1 | 1) => {
    const off = disabled || (direction < 0 ? atMin : atMax);
    return (
      <button
        type="button"
        className="m-number-step"
        tabIndex={-1}
        aria-label={`${direction < 0 ? "Decrease" : "Increase"} ${label}`}
        aria-controls={fieldId}
        aria-disabled={off || undefined}
        disabled={disabled}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (off) return;
          set(typed() + direction * step);
          input.current?.focus();
        }}
      >
        <span aria-hidden="true">{direction < 0 ? "−" : "+"}</span>
      </button>
    );
  };
  return (
    <div
      {...componentRoot("NumberInput")}
      className={cx("m-field m-number-input", className)}
    >
      <label htmlFor={fieldId}>
        {label}
        {required && <RequiredMark />}
      </label>
      <div className="m-input-group" data-invalid={error ? true : undefined}>
        {button(-1)}
        {prefix && <span>{prefix}</span>}
        <input
          ref={input}
          id={fieldId}
          type="text"
          inputMode={
            Number.isInteger(step) && (min ?? 0) >= 0 ? "numeric" : "decimal"
          }
          role="spinbutton"
          name={name}
          value={draft ?? String(value)}
          aria-valuenow={value}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuetext={suffix ? `${value} ${suffix}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          required={required}
          disabled={disabled}
          autoComplete="off"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={onKeyDown}
        />
        {suffix && <span>{suffix}</span>}
        {button(1)}
      </div>
      <FieldFeedback id={messageId} hint={hint} error={error} />
    </div>
  );
}

/**
 * A compact − value + control for a quantity that is only ever nudged, such as
 * a basket line. Unlike NumberInput it has no text box and no visible label:
 * both buttons are in the tab order, stay focusable at a limit and the new
 * value is announced. With `min={0}` (default) the consumer treats 0 as
 * "remove".
 */
export function QuantityStepper({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  size = "md",
  variant = "outlined",
  decreaseLabel,
  increaseLabel,
  name,
  disabled,
  id,
  className,
}: {
  /** Accessible name of the group; the buttons are "Decrease <label>" and "Increase <label>". */
  label: string;
  /** Whole accessible name of the minus button, e.g. translated (default "Decrease <label>"). */
  decreaseLabel?: string;
  /** Whole accessible name of the plus button, e.g. translated (default "Increase <label>"). */
  increaseLabel?: string;
  value: number;
  /** Called with the new number, already clamped to min and max. */
  onChange: (value: number) => void;
  /** Lowest value (default 0). */
  min?: number;
  max?: number;
  /** Amount each press changes the value by (default 1). */
  step?: number;
  /** md (default) uses the control height; sm is for dense rows and keeps the touch target. */
  size?: "sm" | "md";
  /**
   * `outlined` (default) is a bordered pill. `plain` has no border: two text
   * buttons 32px wide and 44px high around the value, for a dense order line.
   */
  variant?: "outlined" | "plain";
  /** Form field name; the number is submitted from a hidden input. */
  name?: string;
  disabled?: boolean;
  id?: string;
  /** On the root element. */
  className?: string;
}) {
  const decimals = places(step);
  const clamp = (n: number) => {
    let next = Math.max(min, n);
    if (max !== undefined) next = Math.min(max, next);
    return Number(next.toFixed(decimals));
  };
  const button = (direction: -1 | 1) => {
    const off =
      disabled ||
      (direction < 0 ? value <= min : max !== undefined && value >= max);
    return (
      <button
        type="button"
        className="m-quantity-step"
        aria-label={
          direction < 0
            ? (decreaseLabel ?? `Decrease ${label}`)
            : (increaseLabel ?? `Increase ${label}`)
        }
        aria-disabled={off || undefined}
        disabled={disabled}
        onClick={() => {
          if (off) return;
          const next = clamp(value + direction * step);
          if (next !== value) onChange(next);
        }}
      >
        <span aria-hidden="true">{direction < 0 ? "−" : "+"}</span>
      </button>
    );
  };
  return (
    <div
      id={id}
      {...componentRoot("QuantityStepper")}
      className={cx("m-quantity-stepper", className)}
      role="group"
      aria-label={label}
      data-size={size === "md" ? undefined : size}
      data-variant={variant === "outlined" ? undefined : variant}
      data-disabled={disabled || undefined}
    >
      {button(-1)}
      {/* Stays mounted and changes content, so each new value is read once. */}
      <span className="m-quantity-value" role="status" aria-atomic="true">
        {value}
      </span>
      {button(1)}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}
