import { KitLink } from "./navigation.js";
import {
  Fragment,
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  type ReactNode,
} from "react";
import {
  Description,
  DialogPanel,
  DialogTitle,
  Menu,
  MenuButton,
  MenuItems,
  MenuItem,
  MenuSection,
  MenuHeading,
  MenuSeparator,
} from "@headlessui/react";
import { ChevronDown, Close, More } from "./icons.js";
import { headingTag, type HeadingLevel } from "./heading.js";
import {
  DialogFrame,
  FieldFeedback,
  LinkContent,
  RequiredMark,
  Swatch,
  cx,
  componentRoot,
  useComponentName,
  focusAway,
  rovingIndex,
  useDomId,
  useField,
  type OverlayPortal,
} from "./internal.js";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** accent: the brand's accent fill (its accent gradient when it defines one) with on-accent text. */
  variant?: "primary" | "secondary" | "ghost" | "danger" | "accent";
  /**
   * Busy: shows a spinner, sets aria-busy and aria-disabled and ignores
   * activation. The button stays focusable, so focus is never lost.
   */
  loading?: boolean;
  /**
   * sm, md (default), lg (44px) or xl (56px, 16px bold), for a full-width
   * primary action. An xl button whose children are two plain spans, such as
   * a label and a total, sets them at either end.
   */
  size?: "sm" | "md" | "lg" | "xl";
  /** Decorative icon; the text remains the accessible name. */
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  /** Show only the icon; the children become screen-reader-only text. */
  iconOnly?: boolean;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      loading = false,
      disabled,
      children,
      className,
      type = "button",
      size = "md",
      icon,
      iconPosition = "start",
      iconOnly = false,
      onClick,
      ...props
    },
    ref,
  ) {
    const glyph = icon && (
      <span className="m-button-icon" aria-hidden="true">
        {icon}
      </span>
    );
    return (
      <button
        {...componentRoot("Button")}
        {...props}
        ref={ref}
        type={type}
        disabled={disabled}
        aria-disabled={(loading && !disabled) || props["aria-disabled"]}
        aria-busy={loading || undefined}
        onClick={(event) => {
          // A busy button keeps focus but must not act or submit its form.
          if (loading) event.preventDefault();
          else onClick?.(event);
        }}
        className={cx("m-button", `m-button-${variant}`, className)}
        data-size={size === "md" ? undefined : size}
        data-icon-only={iconOnly && icon ? true : undefined}
      >
        {loading && <span className="m-spinner" aria-hidden="true" />}
        {iconPosition === "start" && glyph}
        {iconOnly && icon ? (
          <span className="m-sr-only">{children}</span>
        ) : (
          children
        )}
        {iconPosition === "end" && glyph}
      </button>
    );
  },
);
export interface LinkAction {
  label: string;
  href: string;
}
export function ActionLink({
  label,
  href,
  variant = "primary",
  icon,
  count,
  className,
}: LinkAction & {
  variant?: ButtonProps["variant"];
  /** Decorative icon before the label; the label stays the accessible name. */
  icon?: ReactNode;
  /** A small count after the label, such as steps left. */
  count?: number | string;
  className?: string;
}) {
  return (
    <KitLink
      {...componentRoot("ActionLink")}
      className={cx("m-button", `m-button-${variant}`, className)}
      href={href}
    >
      {icon && (
        <span className="m-button-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {label}
      {/* The space keeps the accessible name readable: "Go live 2". */}
      {count !== undefined && (
        <>
          {" "}
          <span className="m-button-count">{count}</span>
        </>
      )}
    </KitLink>
  );
}
export interface ButtonGroupItem {
  label: string;
  /** Run the item's action. Use href instead for navigation. */
  onSelect?: () => void;
  href?: string;
  icon?: ReactNode;
  /** Show only the icon; the label remains the accessible name. */
  iconOnly?: boolean;
  disabled?: boolean;
}
/** Joined row of related secondary actions. Use SegmentedControl to choose one value. */
export function ButtonGroup({
  label,
  items,
  className,
}: {
  label: string;
  items: ButtonGroupItem[];
  className?: string;
}) {
  return (
    <div
      {...componentRoot("ButtonGroup")}
      className={cx("m-button-group", className)}
      role="group"
      aria-label={label}
    >
      {items.map((item) => {
        const content = (
          <>
            {item.icon && (
              <span aria-hidden="true" className="m-button-group-icon">
                {item.icon}
              </span>
            )}
            {!(item.iconOnly && item.icon) && item.label}
          </>
        );
        const name = item.iconOnly && item.icon ? item.label : undefined;
        return item.href && !item.disabled ? (
          <KitLink key={item.label} href={item.href} aria-label={name}>
            {content}
          </KitLink>
        ) : (
          <button
            key={item.label}
            type="button"
            aria-label={name}
            disabled={item.disabled}
            onClick={item.onSelect}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
export type Tone = "neutral" | "info" | "success" | "warning" | "danger";
export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      {...componentRoot("Badge")}
      className={cx("m-badge", className)}
      data-tone={tone === "neutral" ? undefined : tone}
    >
      {children}
    </span>
  );
}
/** Label, hint and error shared by the text fields. Internal: not exported from the package entry. */
export interface FieldDescription {
  label: string;
  hint?: string;
  /** Marks the field invalid; the message is announced when it appears. */
  error?: string;
  /** On the field's root element. */
  className?: string;
}
/** The field label; a required field adds a decorative marker after the text. */
export function FieldLabel({
  htmlFor,
  label,
  required,
  hidden,
}: {
  htmlFor: string;
  label: string;
  required?: boolean;
  /** Keep the label for assistive technology only. */
  hidden?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className={hidden ? "m-sr-only" : undefined}>
      {label}
      {required && <RequiredMark />}
    </label>
  );
}
export interface InputProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "children">,
    FieldDescription {
  prefix?: string;
  suffix?: string;
  /** Decorative icon inside the field, before the text. */
  leadingIcon?: ReactNode;
  /** Decorative icon inside the field, after the text. */
  trailingIcon?: ReactNode;
  /** Button or menu attached to the end of the field, e.g. "Sort" or "Copy". */
  action?: ReactNode;
  /**
   * Hides the label visually and keeps it as the field's accessible name, for
   * a field whose purpose is clear from a placeholder or icon, such as search.
   */
  labelHidden?: boolean;
  /**
   * md (default) matches the control height; lg is a 44px field with 14px
   * text. Named apart from the native `size` attribute, which still works.
   */
  fieldSize?: "md" | "lg";
  /** Not accepted: use label, prefix, suffix or the icon slots. */
  children?: never;
}
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    id,
    prefix,
    suffix,
    leadingIcon,
    trailingIcon,
    action,
    labelHidden,
    fieldSize = "md",
    className,
    children: _children,
    ...props
  },
  ref,
) {
  void _children;
  const { fieldId, messageId, describedBy } = useField({
    id,
    hint,
    error,
    describedBy: props["aria-describedby"],
  });
  return (
    <div {...componentRoot("Input")} className={cx("m-field", className)}>
      <FieldLabel
        htmlFor={fieldId}
        label={label}
        required={props.required}
        hidden={labelHidden}
      />
      <div
        className="m-input-group"
        data-size={fieldSize === "md" ? undefined : fieldSize}
        data-invalid={!!error || undefined}
        data-leading={leadingIcon ? true : undefined}
        data-trailing={trailingIcon ? true : undefined}
      >
        {prefix && <span>{prefix}</span>}
        {leadingIcon && (
          <span className="m-input-icon" aria-hidden="true">
            {leadingIcon}
          </span>
        )}
        <input
          {...props}
          ref={ref}
          id={fieldId}
          aria-invalid={!!error || props["aria-invalid"]}
          aria-describedby={describedBy}
        />
        {trailingIcon && (
          <span className="m-input-icon" aria-hidden="true">
            {trailingIcon}
          </span>
        )}
        {suffix && <span>{suffix}</span>}
        {action && <div className="m-input-action">{action}</div>}
      </div>
      <FieldFeedback id={messageId} hint={hint} error={error} />
    </div>
  );
});
export function Select({
  label,
  options,
  id,
  hint,
  error,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> &
  FieldDescription & { options: { value: string; label: string }[] }) {
  const { fieldId, messageId, describedBy } = useField({
    id,
    hint,
    error,
    describedBy: props["aria-describedby"],
  });
  const listbox = !!props.multiple || (props.size || 0) > 1;
  return (
    <div {...componentRoot("Select")} className={cx("m-field", className)}>
      <FieldLabel htmlFor={fieldId} label={label} required={props.required} />
      <div className="m-select-control" data-listbox={listbox || undefined}>
        <select
          {...props}
          id={fieldId}
          aria-invalid={!!error || props["aria-invalid"]}
          aria-describedby={describedBy}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {!listbox && <ChevronDown />}
      </div>
      <FieldFeedback id={messageId} hint={hint} error={error} />
    </div>
  );
}
/** Groups related fields under a legend; disabled disables every control inside. */
export function Fieldset({
  legend,
  description,
  disabled,
  children,
  className,
}: {
  legend: string;
  description?: string;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <fieldset
      {...componentRoot("Fieldset")}
      className={cx("m-fieldset", className)}
      disabled={disabled}
      aria-describedby={description ? id : undefined}
    >
      <legend>{legend}</legend>
      {description && <p id={id}>{description}</p>}
      <div className="m-fieldset-fields">{children}</div>
    </fieldset>
  );
}
export function TextArea({
  label,
  id,
  hint,
  error,
  mono = false,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> &
  FieldDescription & {
    /** Monospace text, for editing Markdown or code. */
    mono?: boolean;
  }) {
  const { fieldId, messageId, describedBy } = useField({
    id,
    hint,
    error,
    describedBy: props["aria-describedby"],
  });
  return (
    <div {...componentRoot("TextArea")} className={cx("m-field", className)}>
      <FieldLabel htmlFor={fieldId} label={label} required={props.required} />
      <textarea
        {...props}
        id={fieldId}
        data-mono={mono || undefined}
        aria-invalid={!!error || props["aria-invalid"]}
        aria-describedby={describedBy}
      />
      <FieldFeedback id={messageId} hint={hint} error={error} />
    </div>
  );
}
/**
 * Label beside a control, with a description line and an error message under
 * the label, both linked to the control by aria-describedby.
 */
function DescribedChoice({
  component,
  input,
  id,
  label,
  description,
  error,
  required,
  describedBy,
  className,
}: {
  component: string;
  input: (attrs: { id: string; "aria-describedby"?: string }) => ReactNode;
  id?: string;
  label: ReactNode;
  description?: ReactNode;
  error?: string;
  required?: boolean;
  /** The consumer's own aria-describedby, kept before the kit's ids. */
  describedBy?: string;
  className?: string;
}) {
  const generated = useId();
  const fieldId = id || generated;
  const descriptionId = `${fieldId}-description`;
  const messageId = `${fieldId}-message`;
  const ids =
    [describedBy, description && descriptionId, error && messageId]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div
      {...componentRoot(component)}
      className={cx("m-choice", "m-choice-described", className)}
    >
      {input({ id: fieldId, "aria-describedby": ids })}
      <div className="m-choice-text">
        <label htmlFor={fieldId}>
          {label}
          {required && <RequiredMark />}
        </label>
        {description && <p id={descriptionId}>{description}</p>}
        <FieldFeedback id={messageId} error={error} />
      </div>
    </div>
  );
}
/**
 * Keeps a choice in the described layout once it has had a description or
 * error. Switching back to the plain label would remount the input and drop
 * focus mid-interaction (for example a description that changes with the
 * value). If the layout changes while the input has focus, focus follows it.
 */
function useDescribedLayout(
  active: boolean,
  input: { current: HTMLInputElement | null },
) {
  const [described, setDescribed] = useState(false);
  const refocus = useRef(false);
  if (active && !described) {
    refocus.current =
      typeof document !== "undefined" &&
      !!input.current &&
      input.current === document.activeElement;
    setDescribed(true);
  }
  useLayoutEffect(() => {
    if (refocus.current) input.current?.focus();
    refocus.current = false;
  }, [described, input]);
  return described;
}
export function Checkbox({
  label,
  description,
  error,
  className,
  children: _children,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children"> & {
  label: ReactNode;
  /** Secondary line under the label, announced as the description (the checkbox's hint). */
  description?: ReactNode;
  /** Marks the checkbox invalid; the message is announced when it appears. */
  error?: string;
  /** Not accepted: the accessible name is `label`. */
  children?: never;
}) {
  void _children;
  const input = useRef<HTMLInputElement>(null);
  const described = useDescribedLayout(!!(description || error), input);
  if (described)
    return (
      <DescribedChoice
        component="Checkbox"
        id={props.id}
        label={label}
        description={description}
        error={error}
        required={props.required}
        describedBy={props["aria-describedby"]}
        className={className}
        input={(attrs) => (
          <input
            {...props}
            {...attrs}
            ref={input}
            aria-invalid={error ? true : props["aria-invalid"]}
            type="checkbox"
          />
        )}
      />
    );
  return (
    <label {...componentRoot("Checkbox")} className={cx("m-choice", className)}>
      <input {...props} ref={input} type="checkbox" />
      {label}
      {props.required && <RequiredMark />}
    </label>
  );
}
export function Switch({
  label,
  description,
  className,
  children: _children,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role" | "children"> & {
  label: string;
  /** Secondary line under the label, announced as the description. */
  description?: ReactNode;
  /** Not accepted: the accessible name is `label`. */
  children?: never;
}) {
  void _children;
  const input = useRef<HTMLInputElement>(null);
  const described = useDescribedLayout(!!description, input);
  if (described)
    return (
      <DescribedChoice
        component="Switch"
        id={props.id}
        label={label}
        description={description}
        className={className}
        input={(attrs) => (
          <input
            {...props}
            {...attrs}
            ref={input}
            type="checkbox"
            role="switch"
            className="m-switch"
          />
        )}
      />
    );
  return (
    <label {...componentRoot("Switch")} className={cx("m-choice", className)}>
      <input
        {...props}
        ref={input}
        type="checkbox"
        role="switch"
        className="m-switch"
      />
      {label}
    </label>
  );
}
export function RadioGroup({
  label,
  name,
  value,
  onChange,
  options,
  layout = "list",
  hint,
  error,
  required,
  id,
  className,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: {
    value: string;
    label: string;
    description?: string;
    /**
     * A picture across the top of the card, such as a thumbnail of what the
     * option looks like (an img or svg). Decorative: the label names the option.
     */
    media?: ReactNode;
    /** A short tag beside the label, such as Recommended. */
    badge?: string;
    /** The tag's colour: accent marks it out, such as the recommended option. Neutral by default. */
    badgeTone?: "accent";
    /** A line at the foot of the card, such as who the option suits. */
    meta?: string;
    /** CSS colour for the swatches layout; the label stays the accessible name. */
    swatch?: string;
    disabled?: boolean;
  }[];
  /** Stacked cards, a card grid, or colour swatches. */
  layout?: "list" | "grid" | "swatches";
  /** Help under the legend, announced as the group's description. */
  hint?: string;
  /**
   * Marks the group invalid: the message under the legend is announced when
   * it appears and describes the group, and each radio is aria-invalid.
   */
  error?: string;
  /** Marks every radio required and adds a decorative marker to the legend. */
  required?: boolean;
  /** On the fieldset, e.g. the target of an ErrorSummary link. */
  id?: string;
  className?: string;
}) {
  const { messageId, describedBy } = useField({ id, hint, error });
  const base = useDomId("m-radio-");
  return (
    <fieldset
      {...componentRoot("RadioGroup")}
      className={cx("m-radio-group", className)}
      data-layout={layout === "list" ? undefined : layout}
      id={id}
      aria-describedby={describedBy}
      data-invalid={error ? true : undefined}
    >
      <legend>
        {label}
        {required && <RequiredMark />}
      </legend>
      <FieldFeedback id={messageId} hint={hint} error={error} />
      {options.map((o, index) => {
        // The label alone names the radio; the rest of the card describes it.
        const part = (name: string) => `${base}-${index}-${name}`;
        const described =
          layout === "swatches"
            ? []
            : (["badge", "description", "meta"] as const).filter(
                (key) => o[key],
              );
        return (
          <label className="m-radio-card" key={o.value}>
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              disabled={o.disabled}
              required={required}
              aria-invalid={error ? true : undefined}
              aria-labelledby={described.length ? part("label") : undefined}
              aria-describedby={described.map(part).join(" ") || undefined}
              onChange={() => onChange(o.value)}
            />
            {layout === "swatches" ? (
              <Swatch color={o.swatch} label={o.label} />
            ) : o.media || o.badge || o.meta ? (
              <>
                {o.media && (
                  <span className="m-radio-media" aria-hidden="true">
                    {o.media}
                  </span>
                )}
                {/* Spaces keep the parts apart where the card is read as
                  text; the card's layout drops them. */}
                <span>
                  <span className="m-radio-title">
                    <strong id={described.length ? part("label") : undefined}>
                      {o.label}
                    </strong>
                    {o.badge && (
                      <>
                        {" "}
                        <span
                          id={part("badge")}
                          className="m-radio-badge"
                          data-tone={o.badgeTone}
                        >
                          {o.badge}
                        </span>
                      </>
                    )}
                  </span>
                  {o.description && (
                    <>
                      {" "}
                      <span id={part("description")}>{o.description}</span>
                    </>
                  )}
                  {o.meta && (
                    <>
                      {" "}
                      <span id={part("meta")} className="m-radio-meta">
                        {o.meta}
                      </span>
                    </>
                  )}
                </span>
              </>
            ) : (
              <span>
                <strong id={described.length ? part("label") : undefined}>
                  {o.label}
                </strong>
                {o.description && (
                  <span id={part("description")}>{o.description}</span>
                )}
              </span>
            )}
          </label>
        );
      })}
    </fieldset>
  );
}
/** Arrow keys follow reading direction: in right-to-left text ArrowLeft moves forward. */
function logicalKey(key: string, element: Element) {
  if (getComputedStyle(element).direction !== "rtl") return key;
  if (key === "ArrowLeft") return "ArrowRight";
  if (key === "ArrowRight") return "ArrowLeft";
  return key;
}
export function Tabs({
  label,
  value,
  onChange,
  items,
  variant = "underline",
  fullWidth = false,
  countTone = "neutral",
  controls,
  className,
}: {
  label: string;
  /** The selected tab's id. A value matching no tab leaves the first tab in the tab order. */
  value: string;
  onChange: (value: string) => void;
  /**
   * Filter mode: the id of the one element every tab controls, such as a list
   * the tabs filter. Items then carry no `content`, no panels are rendered and
   * that element should be `role="tabpanel"` labelled for the list it shows.
   */
  controls?: string;
  /** Underlined tabs (default) or filled pills. */
  variant?: "underline" | "pills";
  /** Stretch the tabs to share the full width. */
  fullWidth?: boolean;
  /**
   * How counts are drawn: `neutral` (default) is a quiet pill, `accent` a
   * badge on the brand's accent fill, e.g. items in the basket per category.
   */
  countTone?: "neutral" | "accent";
  items: {
    id: string;
    label: string;
    /** The tab's panel. Omit it on every item when `controls` names a shared element. */
    content?: ReactNode;
    /** Shown after the label whenever it is defined, including 0. */
    count?: number | string;
    icon?: ReactNode;
  }[];
  className?: string;
}) {
  const base = useId();
  const tabId = (id: string) => `${base}-${id}-tab`;
  // The tab in the tab order: the selected one, or the first when none matches.
  const focusable = items.some((item) => item.id === value)
    ? value
    : items[0]?.id;
  return (
    <div {...componentRoot("Tabs")} className={className}>
      <div
        className="m-tabs"
        role="tablist"
        aria-label={label}
        data-variant={variant === "underline" ? undefined : variant}
        data-full-width={fullWidth || undefined}
        data-count-tone={countTone === "neutral" ? undefined : countTone}
        onKeyDown={(e) => {
          const focused = items.findIndex(
            (item) => tabId(item.id) === (e.target as Element).id,
          );
          const next = rovingIndex(
            logicalKey(e.key, e.currentTarget),
            focused >= 0
              ? focused
              : items.findIndex((item) => item.id === focusable),
            items.length,
          );
          if (next === null) return;
          e.preventDefault();
          onChange(items[next].id);
          // The tablist's own root, so it also works inside a shadow root.
          (e.currentTarget.getRootNode() as Document | ShadowRoot)
            .getElementById(tabId(items[next].id))
            ?.focus();
        }}
      >
        {items.map((item) => (
          <button
            key={item.id}
            id={tabId(item.id)}
            type="button"
            role="tab"
            aria-selected={item.id === value}
            aria-controls={controls ?? `${base}-${item.id}-panel`}
            tabIndex={item.id === focusable ? 0 : -1}
            onClick={() => onChange(item.id)}
          >
            <LinkContent
              prefix="tab"
              icon={item.icon}
              label={item.label}
              count={item.count}
            />
          </button>
        ))}
      </div>
      {(controls ? [] : items).map((item) => (
        <div
          key={item.id}
          hidden={item.id !== value}
          role="tabpanel"
          id={`${base}-${item.id}-panel`}
          aria-labelledby={tabId(item.id)}
          tabIndex={0}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  actions,
  size = "md",
  className,
  portal = "document",
}: {
  open: boolean;
  onClose: () => void;
  /**
   * Dialog heading. A string names it as before; a node (a badge, a short
   * meta) is still the accessible name through aria-labelledby.
   */
  title: ReactNode;
  /**
   * Subtitle under the title. Phrasing content only (text, links, emphasis):
   * it is rendered in a paragraph and linked with aria-describedby.
   */
  description?: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  /** "lg" widens the panel for rich content such as a product quick view. */
  size?: "md" | "lg";
  /** On the dialog panel. */
  className?: string;
  /**
   * document (default) portals over the page. contained keeps the overlay
   * inside the nearest ThemeProvider scope="container" host.
   */
  portal?: OverlayPortal;
}) {
  const component = useComponentName("Modal");
  const titleId = useId();
  const descriptionId = useId();
  const panelClass = cx("m-dialog-panel", className);
  const panelSize = size === "md" ? undefined : size;
  const contained = portal === "contained";
  const titleEl = contained ? (
    <h2 id={titleId}>{title}</h2>
  ) : (
    <DialogTitle>{title}</DialogTitle>
  );
  const descriptionEl = description ? (
    contained ? (
      <p id={descriptionId} className="m-dialog-description">
        {description}
      </p>
    ) : (
      <Description className="m-dialog-description">{description}</Description>
    )
  ) : null;
  const heading = (
    <div className="m-dialog-heading">
      {descriptionEl ? (
        <div className="m-dialog-titles">
          {titleEl}
          {descriptionEl}
        </div>
      ) : (
        titleEl
      )}
      <Button variant="ghost" onClick={onClose} aria-label="Close dialog">
        Close
      </Button>
    </div>
  );
  const body = (
    <>
      {heading}
      {children}
      {actions && <div className="m-actions">{actions}</div>}
    </>
  );
  return (
    <DialogFrame
      open={open}
      onClose={onClose}
      component={component}
      portal={portal}
      labelledBy={contained ? titleId : undefined}
      describedBy={contained && description ? descriptionId : undefined}
    >
      <div className="m-dialog-position">
        {portal === "contained" ? (
          <div
            className={panelClass}
            data-size={panelSize}
            onClick={(event) => event.stopPropagation()}
          >
            {body}
          </div>
        ) : (
          <DialogPanel transition className={panelClass} data-size={panelSize}>
            {body}
          </DialogPanel>
        )}
      </div>
    </DialogFrame>
  );
}
export interface DropdownItem {
  label: string;
  /** Run an action. Use href instead for navigation. */
  onSelect?: () => void;
  href?: string;
  icon?: ReactNode;
  description?: string;
  /** Items sharing a section are grouped under that heading, separated by a divider. */
  section?: string;
  danger?: boolean;
  disabled?: boolean;
}
export function Dropdown({
  label,
  items,
  icon,
  iconOnly = false,
  variant = "secondary",
  align = "end",
  side = "bottom",
  header,
  trigger,
  columns = false,
  className,
}: {
  /** Trigger text, and its accessible name when iconOnly or when `trigger` is set. */
  label: string;
  items: DropdownItem[];
  /** Trigger icon, e.g. an avatar. Icon-only triggers default to a "more" ellipsis. */
  icon?: ReactNode;
  /** Show only the icon; `label` becomes the trigger's accessible name. */
  iconOnly?: boolean;
  variant?: "secondary" | "ghost";
  align?: "start" | "end";
  /** Where the menu opens: below the trigger (default), or above it, e.g. from a sidebar's footer. */
  side?: "bottom" | "top";
  /** Content above the items, e.g. "Signed in as …". */
  header?: ReactNode;
  /**
   * Your own trigger content in place of the button's label, icon and
   * chevron, such as an avatar with a name. The trigger is a plain full-width
   * row; `label` stays its accessible name.
   */
  trigger?: ReactNode;
  /**
   * Lay the sections out side by side, each under its heading, such as a
   * Browse menu of every page by area. They stack on narrow screens.
   */
  columns?: boolean;
  /** On the trigger button. */
  className?: string;
}) {
  // An icon-only trigger always has an icon, so it never falls back to its label text.
  const triggerIcon = icon ?? (iconOnly ? <More /> : undefined);
  const groups: { section?: string; items: DropdownItem[] }[] = [];
  for (const item of items) {
    const last = groups[groups.length - 1];
    if (last && last.section === item.section) last.items.push(item);
    else groups.push({ section: item.section, items: [item] });
  }
  const entry = (item: DropdownItem) => {
    const content = (
      <>
        {item.icon && (
          <span className="m-menu-icon" aria-hidden="true">
            {item.icon}
          </span>
        )}
        {item.description ? (
          <span className="m-menu-text">
            <span>{item.label}</span>
            <small>{item.description}</small>
          </span>
        ) : (
          item.label
        )}
      </>
    );
    return (
      <MenuItem key={item.label} disabled={item.disabled}>
        {item.href ? (
          <KitLink href={item.href} className={item.danger ? "m-error" : ""}>
            {content}
          </KitLink>
        ) : (
          <button
            type="button"
            className={item.danger ? "m-error" : ""}
            onClick={item.onSelect}
          >
            {content}
          </button>
        )}
      </MenuItem>
    );
  };
  const button = trigger ? (
    <MenuButton
      {...componentRoot("Dropdown")}
      className={cx("m-dropdown-trigger", className)}
      aria-label={label}
    >
      {trigger}
    </MenuButton>
  ) : null;
  return (
    <Menu>
      {button ?? (
        <MenuButton
          {...componentRoot("Dropdown")}
          className={cx("m-button", `m-button-${variant}`, className)}
          aria-label={iconOnly ? label : undefined}
          data-icon-only={iconOnly ? true : undefined}
        >
          {triggerIcon && (
            <span className="m-button-icon" aria-hidden="true">
              {triggerIcon}
            </span>
          )}
          {!iconOnly && label}
          {!iconOnly && (
            <span className="m-button-icon" aria-hidden="true">
              <ChevronDown />
            </span>
          )}
        </MenuButton>
      )}
      <MenuItems
        anchor={`${side} ${align}`}
        transition
        className="m-menu"
        data-columns={columns || undefined}
      >
        {header && <div className="m-menu-header">{header}</div>}
        {columns ? (
          // Side by side: each section is a column; no dividers between them.
          <div className="m-menu-columns">
            {groups.map((group, index) => (
              <MenuSection
                key={`${group.section}:${index}`}
                className="m-menu-column"
              >
                {group.section && (
                  <MenuHeading className="m-menu-heading">
                    {group.section}
                  </MenuHeading>
                )}
                {group.items.map(entry)}
              </MenuSection>
            ))}
          </div>
        ) : (
          groups.map((group, index) =>
            group.section ? (
              <Fragment key={`${group.section}:${index}`}>
                {index > 0 && <MenuSeparator className="m-menu-separator" />}
                <MenuSection>
                  <MenuHeading className="m-menu-heading">
                    {group.section}
                  </MenuHeading>
                  {group.items.map(entry)}
                </MenuSection>
              </Fragment>
            ) : (
              <Fragment key={`items:${index}`}>
                {index > 0 && <MenuSeparator className="m-menu-separator" />}
                {group.items.map(entry)}
              </Fragment>
            ),
          )
        )}
      </MenuItems>
    </Menu>
  );
}
export function Notice({
  title,
  children,
  tone = "neutral",
  announce = false,
  actions,
  onDismiss,
  dismissLabel,
  id,
  className,
}: {
  title: string;
  children?: ReactNode;
  tone?: Tone;
  /**
   * Announce the notice to assistive technology when it appears and when its
   * title changes: politely, or assertively for the danger tone.
   */
  announce?: boolean;
  /** Links or buttons such as "View details". */
  actions?: ReactNode;
  /** Called by the dismiss button; focus moves to the next control on the page. */
  onDismiss?: () => void;
  /** Accessible name for the dismiss button; defaults to "Dismiss {title}". */
  dismissLabel?: string;
  id?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  // A status region only announces changes made after it is in the document,
  // so a polite notice re-inserts its title once it has mounted; the region is
  // atomic, so the whole notice is read. An alert is announced on insertion.
  const polite = announce && tone !== "danger";
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (polite) setLive(true);
  }, [polite]);
  return (
    <div
      ref={root}
      id={id}
      {...componentRoot("Notice")}
      className={cx("m-notice", className)}
      data-tone={tone === "neutral" ? undefined : tone}
      role={announce ? (tone === "danger" ? "alert" : "status") : undefined}
      aria-atomic={polite || undefined}
      data-dismissible={onDismiss ? true : undefined}
    >
      <strong key={live ? "live" : "initial"}>{title}</strong>
      {children && <div>{children}</div>}
      {actions && <div className="m-notice-actions">{actions}</div>}
      {onDismiss && (
        <button
          type="button"
          className="m-notice-dismiss"
          aria-label={dismissLabel ?? `Dismiss ${title}`}
          onClick={() => {
            onDismiss();
            focusAway(root.current);
          }}
        >
          <Close />
        </button>
      )}
    </div>
  );
}
/** One problem in an ErrorSummary. */
export interface ErrorSummaryItem {
  /** The field's error, worded the same as the message under the field. */
  message: string;
  /** Link to the field; defaults to `#target`. Omit both for a form-level problem without a link. */
  href?: string;
  /**
   * Id of the field the link focuses. Defaults to the id in an in-page
   * `href`. For a group (a RadioGroup's fieldset, a CodeInput) the checked
   * or first enabled control inside takes focus.
   */
  target?: string;
}
const FOCUSABLE_CONTROL =
  'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex="-1"])';
/**
 * Moves focus to the field an ErrorSummary link names, and scrolls its label
 * or legend into view with it, so the question is visible with the control.
 */
function focusField(target: HTMLElement) {
  const control = target.matches(FOCUSABLE_CONTROL)
    ? target
    : (target.querySelector<HTMLElement>(
        "input:is([type=radio], [type=checkbox]):checked:not(:disabled)",
      ) ?? target.querySelector<HTMLElement>(FOCUSABLE_CONTROL));
  const focusable = control ?? (target.tabIndex >= -1 ? target : null);
  const anchor =
    target instanceof HTMLFieldSetElement
      ? target.querySelector("legend")
      : control instanceof HTMLInputElement ||
          control instanceof HTMLSelectElement ||
          control instanceof HTMLTextAreaElement
        ? control.labels?.[0]
        : null;
  focusable?.focus({ preventScroll: true });
  (anchor ?? focusable ?? target).scrollIntoView({ block: "center" });
}
/**
 * The problems that stopped a form submitting, above the form, each linking
 * to its field. It is an alert, and it takes focus when it appears and after
 * every failed submit (`submitCount`), so keyboard and screen reader users
 * start from the list. Following a link focuses the field without changing the
 * URL. Renders nothing while `errors` is empty.
 */
export function ErrorSummary({
  errors,
  title = "There is a problem",
  headingLevel = 2,
  autoFocus = true,
  submitCount,
  id,
  className,
}: {
  errors: ErrorSummaryItem[];
  title?: string;
  headingLevel?: HeadingLevel;
  /**
   * Move focus to the summary when it appears and whenever `submitCount`
   * changes. Turn off only where focus must stay put; the alert still
   * announces the summary.
   */
  autoFocus?: boolean;
  /**
   * Count of failed submits. A change moves focus to the summary again even
   * when the errors are the same; clearing a fixed field's error does not.
   */
  submitCount?: number;
  id?: string;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const titleId = useDomId("m-error-summary-");
  const shown = errors.length > 0;
  useEffect(() => {
    if (shown && autoFocus) root.current?.focus();
    // Focus only on appearing and on a new submit, never while errors clear.
  }, [shown, submitCount]);
  if (!shown) return null;
  const Heading = headingTag(headingLevel);
  return (
    <div
      ref={root}
      id={id}
      {...componentRoot("ErrorSummary")}
      className={cx("m-error-summary", className)}
      role="alert"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <Heading id={titleId} className="m-error-summary-title">
        {title}
      </Heading>
      <ul>
        {errors.map((error, index) => {
          const href =
            error.href ?? (error.target ? `#${error.target}` : undefined);
          const target =
            error.target ??
            (href?.startsWith("#")
              ? decodeURIComponent(href.slice(1))
              : undefined);
          return (
            <li key={`${error.message}:${href}:${index}`}>
              {href ? (
                <a
                  href={href}
                  onClick={(event) => {
                    if (
                      !target ||
                      event.defaultPrevented ||
                      event.button !== 0 ||
                      event.metaKey ||
                      event.ctrlKey ||
                      event.shiftKey ||
                      event.altKey
                    )
                      return;
                    const field =
                      event.currentTarget.ownerDocument.getElementById(target);
                    if (!field) return;
                    event.preventDefault();
                    focusField(field);
                  }}
                >
                  {error.message}
                </a>
              ) : (
                error.message
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
export function EmptyState({
  title,
  description,
  action,
  icon,
  dashed,
  align = "center",
  headingLevel = 3,
  children,
  id,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  /** Decorative illustration or icon above the title. */
  icon?: ReactNode;
  /** Draws a dashed-border box, e.g. a "create your first" tile. */
  dashed?: boolean;
  /** `start` left-aligns the content for starting-point and template layouts. */
  align?: "center" | "start";
  /** Level of the title heading, so the page keeps a correct outline. */
  headingLevel?: HeadingLevel;
  /** Extra content after the action, e.g. starting points or recommendations. */
  children?: ReactNode;
  id?: string;
  className?: string;
}) {
  const Heading = headingTag(headingLevel);
  return (
    <div
      id={id}
      {...componentRoot("EmptyState")}
      className={cx("m-empty", className)}
      data-dashed={dashed || undefined}
      data-align={align === "start" ? "start" : undefined}
    >
      {icon && (
        <span className="m-empty-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <Heading>{title}</Heading>
      {description && <p>{description}</p>}
      {action}
      {children && <div className="m-empty-extra">{children}</div>}
    </div>
  );
}
