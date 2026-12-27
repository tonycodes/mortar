// Sign-in and registration building blocks: the auth page shell, provider
// buttons and the password and one-time-code fields. See docs/auth-flows.md.
import {
  forwardRef,
  useId,
  useState,
  type CSSProperties,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import {
  Button,
  FieldLabel,
  Input,
  type FieldDescription,
} from "./primitives.js";
import { BrandMark } from "./layout.js";
import { Check, Circle, Eye, EyeOff } from "./icons.js";
import { headingTag, type HeadingLevel } from "./heading.js";
import { FieldFeedback, componentRoot, cx, useField } from "./internal.js";

/** A sign-in provider such as GitHub or Google; the auth SDK handles `onSelect`. */
export interface SignInProvider {
  id: string;
  label: string;
  /** Decorative logo; the label stays the accessible name. */
  icon?: ReactNode;
  onSelect: () => void;
}
export interface ProviderButtonsProps {
  providers: SignInProvider[];
  /** `grid` sets the buttons side by side where they fit, e.g. two short labels. */
  layout?: "list" | "grid";
  /** Names the group of buttons, e.g. "Sign in with". */
  label?: string;
  className?: string;
}
/**
 * One full-width secondary button per sign-in provider. Pair it with a
 * labelled Divider ("or continue with") above or below the email form.
 */
export function ProviderButtons({
  providers,
  layout = "list",
  label,
  className,
}: ProviderButtonsProps) {
  return (
    <div
      {...componentRoot("ProviderButtons")}
      className={cx("m-provider-buttons", className)}
      role={label ? "group" : undefined}
      aria-label={label}
      data-layout={layout === "list" ? undefined : layout}
    >
      {providers.map((provider) => (
        <Button
          key={provider.id}
          variant="secondary"
          icon={provider.icon}
          onClick={provider.onSelect}
        >
          {provider.label}
        </Button>
      ))}
    </div>
  );
}

/** The logo, heading and description that open an auth panel (internal). */
export function AuthHeader({
  logo,
  title,
  description,
  headingLevel,
  headingId,
  className,
  titleClassName,
}: {
  logo?: ReactNode;
  title: string;
  /** Phrasing content only; rendered inside a `<p>`. */
  description?: ReactNode;
  headingLevel: HeadingLevel;
  headingId: string;
  className?: string;
  titleClassName: string;
}) {
  const Heading = headingTag(headingLevel);
  return (
    <header className={className}>
      {logo && <BrandMark logo={logo} />}
      <Heading id={headingId} className={titleClassName}>
        {title}
      </Heading>
      {description && <p>{description}</p>}
    </header>
  );
}

export interface AuthLayoutProps {
  /** The screen's heading, e.g. "Sign in to your account". */
  title: string;
  /** Phrasing content only (text, links, emphasis). Rendered inside a `<p>`. */
  description?: ReactNode;
  /** Logo node above the heading. */
  logo?: ReactNode;
  /**
   * `center` sets the form on the page, `cards` on a raised card, and `split`
   * beside the `aside` on wide screens.
   */
  layout?: "center" | "cards" | "split";
  /** The page's h1 by default; lower it only when another h1 precedes the layout. */
  headingLevel?: HeadingLevel;
  /** The form. A `<form>` placed directly here stacks its fields, and its direct Button children fill the width. */
  children: ReactNode;
  /** Text under the form, e.g. "Don't have an account? Sign up". */
  footer?: ReactNode;
  /**
   * Image, quote or product art beside the form; shown only with `layout="split"`.
   * On narrow screens text moves below the form and a lone image or video is hidden.
   */
  aside?: ReactNode;
  /** Decorative background element (e.g. AmbientMarquee) rendered behind the auth shell. */
  backdrop?: ReactNode;
  id?: string;
  className?: string;
}
/**
 * The page shell for sign-in, sign-up, password reset and verification
 * screens. It renders the page's `main` landmark, named by the heading.
 */
export function AuthLayout({
  title,
  description,
  logo,
  layout = "center",
  headingLevel = 1,
  children,
  footer,
  aside,
  backdrop,
  id,
  className,
}: AuthLayoutProps) {
  const headingId = useId();
  return (
    <div
      id={id}
      {...componentRoot("AuthLayout")}
      className={cx("m-auth", className)}
      data-layout={layout === "center" ? undefined : layout}
    >
      {backdrop}
      <main className="m-auth-main" aria-labelledby={headingId}>
        <div className="m-auth-panel">
          <AuthHeader
            className="m-auth-header"
            titleClassName="m-auth-title"
            logo={logo}
            title={title}
            description={description}
            headingLevel={headingLevel}
            headingId={headingId}
          />
          <div className="m-auth-body">{children}</div>
          {footer && <footer className="m-auth-footer">{footer}</footer>}
        </div>
      </main>
      {layout === "split" && aside && (
        <aside className="m-auth-aside">{aside}</aside>
      )}
    </div>
  );
}

export interface PasswordRequirement {
  /** Shown before the password is typed, e.g. "At least 12 characters". */
  label: string;
  met: boolean;
}
export interface PasswordStrength {
  /** 0 (very weak) to 4 (very strong), e.g. from zxcvbn's score. */
  value: 0 | 1 | 2 | 3 | 4;
  /** Visible and announced value, e.g. "Strong". */
  label: string;
}
export interface PasswordInputProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "children">,
    FieldDescription {
  /**
   * `current` (sign-in) sets autocomplete="current-password"; `new` (sign-up,
   * reset) sets "new-password" so password managers offer to generate one.
   */
  purpose?: "current" | "new";
  /** Rules shown under the field from the start, each marked met or not met as the person types. */
  requirements?: PasswordRequirement[];
  /** Strength meter under the field. */
  strength?: PasswordStrength;
  /** Accessible name of the show/hide toggle; its pressed state says whether the password is visible. */
  toggleLabel?: string;
  /** Not accepted: the accessible name is `label`. */
  children?: never;
}
/**
 * Password field with a show/hide toggle, optional requirement checklist and
 * strength meter. Paste is never blocked.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    {
      label,
      hint,
      error,
      id,
      className,
      purpose = "current",
      requirements,
      strength,
      toggleLabel = "Show password",
      autoComplete,
      children: _children,
      ...props
    },
    ref,
  ) {
    void _children;
    const [visible, setVisible] = useState(false);
    const requirementsId = useId();
    const { fieldId, messageId, describedBy } = useField({
      id,
      hint,
      error,
      describedBy: props["aria-describedby"],
    });
    const allMet = !!requirements?.length && requirements.every((r) => r.met);
    // The status region speaks only when the overall state flips, not on
    // every keystroke: silent until every rule has been met once.
    const [everMet, setEverMet] = useState(false);
    if (allMet && !everMet) setEverMet(true);
    const status = allMet
      ? "All password requirements met."
      : everMet
        ? "Password no longer meets every requirement."
        : "";
    return (
      <div
        {...componentRoot("PasswordInput")}
        className={cx("m-field", "m-password", className)}
      >
        <FieldLabel htmlFor={fieldId} label={label} required={props.required} />
        <div className="m-input-group" data-invalid={!!error || undefined}>
          <input
            {...props}
            ref={ref}
            id={fieldId}
            type={visible ? "text" : "password"}
            autoComplete={
              autoComplete ??
              (purpose === "new" ? "new-password" : "current-password")
            }
            autoCapitalize="off"
            spellCheck={false}
            aria-invalid={!!error || props["aria-invalid"]}
            aria-describedby={
              [describedBy, requirements?.length && requirementsId]
                .filter(Boolean)
                .join(" ") || undefined
            }
          />
          <button
            type="button"
            className="m-password-toggle"
            aria-pressed={visible}
            aria-controls={fieldId}
            disabled={props.disabled}
            // A pointer press keeps focus where it was (usually the field).
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOff /> : <Eye />}
            <span className="m-sr-only">{toggleLabel}</span>
          </button>
        </div>
        <FieldFeedback id={messageId} hint={hint} error={error} />
        {strength && <StrengthMeter strength={strength} />}
        {requirements && requirements.length > 0 && (
          <>
            <ul
              id={requirementsId}
              className="m-password-requirements"
              aria-label="Password requirements"
            >
              {requirements.map((rule) => (
                <li key={rule.label} data-met={rule.met || undefined}>
                  {rule.met ? <Check /> : <Circle />}
                  <span>{rule.label}</span>
                  <span className="m-sr-only">
                    {rule.met ? ", met" : ", not met"}
                  </span>
                </li>
              ))}
            </ul>
            <p role="status" className="m-sr-only">
              {status}
            </p>
          </>
        )}
      </div>
    );
  },
);

function StrengthMeter({ strength }: { strength: PasswordStrength }) {
  const labelId = useId();
  const value = Math.max(0, Math.min(4, Math.round(strength.value)));
  return (
    <div className="m-password-strength" data-value={value}>
      <span id={labelId} className="m-sr-only">
        Password strength
      </span>
      <div
        className="m-password-meter"
        role="meter"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={value}
        aria-valuetext={strength.label}
      >
        {[1, 2, 3, 4].map((step) => (
          <span key={step} data-on={value >= step || undefined} />
        ))}
      </div>
      <span aria-hidden="true">{strength.label}</span>
    </div>
  );
}

export interface CodeInputProps extends FieldDescription {
  /** Number of characters; one visual cell each. */
  length?: number;
  /** Controlled value; pair with `onChange`. */
  value?: string;
  defaultValue?: string;
  /** The cleaned code after each edit: allowed characters only, at most `length`. */
  onChange?: (value: string) => void;
  /**
   * Called once when the code reaches `length` characters, by typing, paste or
   * autofill. Submitting here is opt-in; without it the person submits the form.
   */
  onComplete?: (code: string) => void;
  /** Accept letters as well as digits (upper-cased); digits only by default. */
  alphanumeric?: boolean;
  /** Id of the input, e.g. the target of an error summary link. */
  id?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}
/**
 * One-time code field: a single input shown as one cell per character, so
 * screen readers, paste and SMS or password-manager autofill all see one
 * field (autocomplete="one-time-code").
 */
export const CodeInput = forwardRef<HTMLInputElement, CodeInputProps>(
  function CodeInput(
    {
      label,
      hint,
      error,
      className,
      length = 6,
      value: controlled,
      defaultValue = "",
      onChange,
      onComplete,
      alphanumeric = false,
      id,
      name,
      required,
      disabled,
      autoFocus,
    },
    ref,
  ) {
    const clean = (text: string) =>
      (alphanumeric
        ? text.replace(/[^a-z0-9]/gi, "").toUpperCase()
        : text.replace(/\D/g, "")
      ).slice(0, length);
    const [local, setLocal] = useState(() => clean(defaultValue));
    const value = controlled === undefined ? local : clean(controlled);
    const [focused, setFocused] = useState(false);
    const { fieldId, messageId, describedBy } = useField({ id, hint, error });
    const active = focused ? Math.min(value.length, length - 1) : -1;
    return (
      <div
        {...componentRoot("CodeInput")}
        className={cx("m-field", "m-code-input", className)}
        data-disabled={disabled || undefined}
      >
        <FieldLabel htmlFor={fieldId} label={label} required={required} />
        <div
          className="m-code-control"
          data-invalid={!!error || undefined}
          style={{ "--m-code-length": length } as CSSProperties}
        >
          <input
            ref={ref}
            id={fieldId}
            name={name}
            type="text"
            inputMode={alphanumeric ? "text" : "numeric"}
            autoComplete="one-time-code"
            autoCapitalize={alphanumeric ? "characters" : "off"}
            autoCorrect="off"
            spellCheck={false}
            pattern={
              alphanumeric ? `[A-Za-z0-9]{${length}}` : `[0-9]{${length}}`
            }
            required={required}
            disabled={disabled}
            autoFocus={autoFocus}
            value={value}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            // Keep the caret after the last character, so typing fills the
            // next cell and Backspace clears the previous one.
            onSelect={(event) => {
              const input = event.currentTarget;
              const end = input.value.length;
              if (
                input.selectionStart === input.selectionEnd &&
                input.selectionStart !== end
              )
                input.setSelectionRange(end, end);
            }}
            onChange={(event) => {
              const next = clean(event.target.value);
              if (controlled === undefined) setLocal(next);
              onChange?.(next);
              if (next !== value && next.length === length) onComplete?.(next);
            }}
          />
          <div className="m-code-cells" aria-hidden="true">
            {Array.from({ length }, (_, index) => (
              <span
                key={index}
                className="m-code-cell"
                data-filled={index < value.length || undefined}
                data-active={index === active || undefined}
              >
                {value[index]}
              </span>
            ))}
          </div>
        </div>
        <FieldFeedback id={messageId} hint={hint} error={error} />
      </div>
    );
  },
);

export interface MagicLinkFormProps {
  /** Called with the trimmed email address; reject to show an error message. */
  onSubmit: (email: string) => void | Promise<void>;
  label?: string;
  placeholder?: string;
  submitLabel?: string;
  submittingLabel?: string;
  /** Message announced after a successful submit; `{email}` is replaced. */
  sentMessage?: string;
  id?: string;
  className?: string;
}

/**
 * Passwordless email magic-link form composed from Mortar's Input and Button,
 * with accessible live-region status feedback.
 */
export function MagicLinkForm({
  onSubmit,
  label = "Email address",
  placeholder = "name@company.com",
  submitLabel = "Send magic link",
  submittingLabel = "Sending link…",
  sentMessage = "Check {email} for your sign-in link.",
  id,
  className,
}: MagicLinkFormProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{
    tone: "success" | "danger";
    text: string;
  } | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const field = event.currentTarget.querySelector<HTMLInputElement>(
      'input[name="email"]',
    );
    const raw = email || field?.value || "";
    const trimmed = raw.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setStatus(null);
    try {
      await onSubmit(trimmed);
      setStatus({
        tone: "success",
        text: sentMessage.replaceAll("{email}", trimmed),
      });
      setEmail("");
    } catch (err) {
      setStatus({
        tone: "danger",
        text:
          err instanceof Error ? err.message : "Could not send sign-in link.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      id={id}
      {...componentRoot("MagicLinkForm")}
      className={cx("m-magic-link", className)}
      onSubmit={handleSubmit}
    >
      <Input
        label={label}
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder={placeholder}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button type="submit" loading={submitting}>
        {submitting ? submittingLabel : submitLabel}
      </Button>
      <p
        role="status"
        aria-live="polite"
        className="m-magic-link-status"
        data-tone={status?.tone}
      >
        {status?.text ?? ""}
      </p>
    </form>
  );
}

export type OAuthProviderId = "github" | "google" | "apple" | "bitbucket";

export interface ProviderIconProps {
  provider: OAuthProviderId;
  size?: number;
  className?: string;
}

/** Decorative OAuth provider mark for use inside `ProviderButtons`. */
export function ProviderIcon({
  provider,
  size = 16,
  className,
}: ProviderIconProps) {
  switch (provider) {
    case "github":
      return (
        <svg
          {...componentRoot("ProviderIcon")}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={cx("m-provider-icon", className)}
          aria-hidden="true"
        >
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
      );
    case "google":
      return (
        <svg
          {...componentRoot("ProviderIcon")}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          className={cx("m-provider-icon", className)}
          aria-hidden="true"
        >
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
      );
    case "apple":
      return (
        <svg
          {...componentRoot("ProviderIcon")}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={cx("m-provider-icon", className)}
          aria-hidden="true"
        >
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
        </svg>
      );
    case "bitbucket":
      return (
        <svg
          {...componentRoot("ProviderIcon")}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={cx("m-provider-icon", className)}
          aria-hidden="true"
        >
          <path d="M.778 1.213a.768.768 0 00-.768.892l3.263 19.81c.084.5.515.868 1.022.873H19.95a.772.772 0 00.77-.646l3.27-20.03a.768.768 0 00-.768-.892zM14.52 15.53H9.522L8.17 8.466h7.561z" />
        </svg>
      );
  }
}
