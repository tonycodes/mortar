import { useId, useState } from "react";
import { Star } from "./icons.js";
import {
  componentRoot,
  cx,
  FieldFeedback,
  RequiredMark,
  useField,
} from "./internal.js";

/**
 * A star rating someone sets, for review and feedback forms: a group of
 * native radios, one per star, so arrow keys, forms and screen readers work
 * as they do for any radio group.
 */
export function Rating({
  label,
  value,
  onChange,
  max = 5,
  labels,
  name,
  hint,
  error,
  required,
  disabled,
  id,
  className,
}: {
  /** The question, shown as the group's legend. */
  label: string;
  /** The chosen number of stars; 0 for none. */
  value: number;
  onChange: (value: number) => void;
  /** Number of stars (default 5). */
  max?: number;
  /** A name for each star, lowest first, such as "Poor" to "Excellent". Defaults to "1 star", "2 stars" and so on. */
  labels?: string[];
  /** Form field name; the chosen number is submitted. */
  name?: string;
  /** Help under the legend, announced as the group's description. */
  hint?: string;
  /** Marks the group invalid: the message under the legend is announced when it appears and describes the group. */
  error?: string;
  /** Marks the stars required and adds a decorative marker to the legend. */
  required?: boolean;
  disabled?: boolean;
  /** On the fieldset, e.g. the target of an ErrorSummary link. */
  id?: string;
  className?: string;
}) {
  const { messageId, describedBy } = useField({ id, hint, error });
  const generated = useId();
  const group = name ?? generated;
  // Pointing at a star previews it; leaving the stars shows the value again.
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;
  const starName = (n: number) =>
    labels?.[n - 1] ?? `${n} ${n === 1 ? "star" : "stars"}`;
  return (
    <fieldset
      {...componentRoot("Rating")}
      className={cx("m-rating-input", className)}
      id={id}
      disabled={disabled}
      aria-describedby={describedBy}
      data-invalid={error ? true : undefined}
    >
      <legend>
        {label}
        {required && <RequiredMark />}
      </legend>
      <FieldFeedback id={messageId} hint={hint} error={error} />
      <div className="m-rating-stars" onMouseLeave={() => setHover(null)}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <label
            key={n}
            className="m-rating-star"
            data-filled={shown >= n || undefined}
            onMouseEnter={() => !disabled && setHover(n)}
          >
            <input
              type="radio"
              className="m-sr-only"
              name={group}
              value={n}
              checked={value === n}
              required={required}
              aria-invalid={error ? true : undefined}
              onChange={() => onChange(n)}
            />
            <Star />
            <span className="m-sr-only">{starName(n)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
