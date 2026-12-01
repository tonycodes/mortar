import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { FieldFeedback, componentRoot, cx, useField } from "./internal.js";

/** A range slider's value: the lower and upper ends, in that order. */
export type SliderRange = [number, number];

export interface SliderProps<V extends number | SliderRange = number> {
  /** Visible label; names the slider, or the group of two thumbs. */
  label: string;
  /** Controlled value: a number, or `[low, high]` for a range with two thumbs. */
  value?: V;
  /** Uncontrolled starting value; a `[low, high]` pair makes it a range. */
  defaultValue?: V;
  /** Called with the next value (the same shape as `value`). */
  onChange?: (value: V) => void;
  /**
   * Called once a change is finished, with the final value: when a drag or a
   * press on the track ends, and after each key press. Use it to fetch or
   * filter once instead of on every step of a drag.
   */
  onChangeEnd?: (value: V) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Text for a value, such as a price: shown beside the label and read as aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Accessible names of a range's two thumbs, such as ["Minimum price", "Maximum price"]. */
  thumbLabels?: [string, string];
  disabled?: boolean;
  hint?: string;
  /** Marks the slider invalid; the message is announced when it appears. */
  error?: string;
  /** Form field name: a hidden input carries the value (one per thumb for a range). */
  name?: string;
  id?: string;
  /** On the root element. */
  className?: string;
}

const decimals = (n: number) => {
  const text = String(n);
  const dot = text.indexOf(".");
  return dot < 0 ? 0 : text.length - dot - 1;
};

/**
 * A slider for a number, or a range with two thumbs, such as a price filter or
 * a pricing calculator. Each thumb is an APG `role="slider"`: arrow keys move
 * it by `step`, Page Up and Page Down by a tenth of the range, Home and End to
 * its limits, and a drag or a press on the track moves the nearest thumb.
 * Horizontal keys and pointer positions follow the writing direction.
 */
export function Slider<V extends number | SliderRange = number>({
  label,
  value,
  defaultValue,
  onChange,
  onChangeEnd,
  min = 0,
  max = 100,
  step = 1,
  formatValue,
  thumbLabels,
  disabled,
  hint,
  error,
  name,
  id,
  className,
}: SliderProps<V>) {
  const range = Array.isArray(value ?? defaultValue);
  const labelId = useId();
  const { fieldId, messageId, describedBy } = useField({ id, hint, error });
  const span = max > min ? max - min : 1;
  const snap = (raw: number) => {
    const stepped = Math.round((raw - min) / step) * step + min;
    const fixed = Number(
      stepped.toFixed(Math.max(decimals(step), decimals(min))),
    );
    return Math.min(max, Math.max(min, fixed));
  };
  const normalise = (v: number | SliderRange | undefined): number[] => {
    const list = Array.isArray(v) ? [v[0], v[1]] : [v ?? min];
    if (range && list.length < 2) list.push(max);
    const snapped = list.map((n) => snap(Number.isFinite(n) ? n : min));
    return range ? [Math.min(...snapped), Math.max(...snapped)] : snapped;
  };
  const [inner, setInner] = useState(() =>
    normalise(defaultValue ?? (range ? [min, max] : min)),
  );
  const current = value !== undefined ? normalise(value) : inner;
  // Pointer moves read the latest value between renders.
  const latest = useRef(current);
  latest.current = current;
  const thumbs = useRef<(HTMLDivElement | null)[]>([]);
  // Thumb centres span the control, so pointer positions are measured on it.
  const control = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  // The value when a drag started, so its end reports only a real change.
  const dragFrom = useRef<number[]>([]);
  const finish = (from: number[]) => {
    const now = latest.current;
    if (now.every((n, i) => n === from[i])) return;
    onChangeEnd?.((range ? [now[0], now[1]] : now[0]) as V);
  };

  const commit = (next: number[]) => {
    if (next.every((n, i) => n === latest.current[i])) return;
    latest.current = next;
    if (value === undefined) setInner(next);
    onChange?.((range ? [next[0], next[1]] : next[0]) as V);
  };
  const move = (index: number, raw: number) => {
    const next = [...latest.current];
    const low = range && index === 1 ? next[0] : min;
    const high = range && index === 0 ? next[1] : max;
    next[index] = Math.min(high, Math.max(low, snap(raw)));
    commit(next);
  };
  const rtl = () =>
    !!control.current && getComputedStyle(control.current).direction === "rtl";
  const at = (clientX: number) => {
    const box = control.current!.getBoundingClientRect();
    let fraction = box.width ? (clientX - box.left) / box.width : 0;
    fraction = Math.min(1, Math.max(0, fraction));
    if (rtl()) fraction = 1 - fraction;
    return min + fraction * span;
  };
  const big = Math.max(step, Math.round(span / 10 / step) * step);
  const onKeyDown = (index: number) => (event: KeyboardEvent) => {
    if (disabled) return;
    const v = latest.current[index];
    const forward = rtl() ? "ArrowLeft" : "ArrowRight";
    const back = rtl() ? "ArrowRight" : "ArrowLeft";
    const next =
      event.key === forward || event.key === "ArrowUp"
        ? v + step
        : event.key === back || event.key === "ArrowDown"
          ? v - step
          : event.key === "PageUp"
            ? v + big
            : event.key === "PageDown"
              ? v - big
              : event.key === "Home"
                ? min
                : event.key === "End"
                  ? max
                  : undefined;
    if (next === undefined) return;
    event.preventDefault();
    const from = latest.current;
    move(index, next);
    finish(from);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    // Stops the compatibility mousedown, so focus stays on the thumb.
    event.preventDefault();
    const raw = at(event.clientX);
    const [low, high] = latest.current;
    let index = 0;
    if (range)
      index =
        low === high
          ? raw > high
            ? 1
            : 0
          : Math.abs(raw - low) <= Math.abs(raw - high)
            ? 0
            : 1;
    dragging.current = index;
    dragFrom.current = latest.current;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    move(index, raw);
    thumbs.current[index]?.focus();
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragging.current === null) return;
    move(dragging.current, at(event.clientX));
  };
  const endDrag = () => {
    if (dragging.current === null) return;
    dragging.current = null;
    finish(dragFrom.current);
  };

  const text = (n: number) => (formatValue ? formatValue(n) : String(n));
  const percent = (n: number) => ((n - min) / span) * 100;
  const names = range
    ? (thumbLabels ?? [`${label} minimum`, `${label} maximum`])
    : undefined;
  return (
    <div
      {...componentRoot("Slider")}
      className={cx("m-field m-slider", className)}
      data-disabled={disabled || undefined}
      data-range={range || undefined}
    >
      <div className="m-slider-header">
        <span
          id={labelId}
          className="m-slider-label"
          onClick={() => !disabled && thumbs.current[0]?.focus()}
        >
          {label}
        </span>
        <span className="m-slider-value" aria-hidden="true">
          {current.map(text).join(" – ")}
        </span>
      </div>
      <div
        ref={control}
        className="m-slider-control"
        role={range ? "group" : undefined}
        aria-labelledby={range ? labelId : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div className="m-slider-track" data-invalid={!!error || undefined} />
        <div
          className="m-slider-fill"
          style={{
            insetInlineStart: range ? `${percent(current[0])}%` : undefined,
            insetInlineEnd: `${100 - percent(current[current.length - 1])}%`,
          }}
        />
        {current.map((n, index) => (
          <div
            key={index}
            ref={(el) => {
              thumbs.current[index] = el;
            }}
            id={index === 0 ? fieldId : undefined}
            role="slider"
            tabIndex={disabled ? undefined : 0}
            className="m-slider-thumb"
            style={{ insetInlineStart: `${percent(n)}%` }}
            aria-orientation="horizontal"
            aria-valuemin={range && index === 1 ? current[0] : min}
            aria-valuemax={range && index === 0 ? current[1] : max}
            aria-valuenow={n}
            aria-valuetext={formatValue ? text(n) : undefined}
            aria-labelledby={names ? undefined : labelId}
            aria-label={names?.[index]}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            aria-disabled={disabled || undefined}
            onKeyDown={onKeyDown(index)}
          />
        ))}
      </div>
      {name &&
        current.map((n, index) => (
          <input
            key={index}
            type="hidden"
            name={name}
            value={n}
            disabled={disabled}
          />
        ))}
      <FieldFeedback id={messageId} hint={hint} error={error} />
    </div>
  );
}
