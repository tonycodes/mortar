/* @tonycodes-ui/mortar/email: transactional email built on React Email
   (the optional peer dependency @react-email/components). See docs/email.md. */

export { emailTheme } from "./email-theme.js";
export type { EmailPalette, EmailTheme } from "./email-theme.js";
export {
  EmailShell,
  EmailHeading,
  EmailText,
  EmailButton,
  EmailLink,
  EmailCode,
  EmailInlineCode,
  EmailCallout,
  EmailDivider,
  EmailSummary,
  renderEmail,
} from "./email-components.js";
export type {
  EmailLogo,
  EmailShape,
  EmailShellProps,
  EmailHeadingProps,
  EmailTextProps,
  EmailButtonProps,
  EmailLinkProps,
  EmailCodeProps,
  EmailInlineCodeProps,
  EmailCalloutProps,
  EmailSummaryItem,
  EmailSummaryProps,
  RenderedEmail,
} from "./email-components.js";
export {
  VerifyEmail,
  MagicLink,
  PasswordReset,
  Invite,
  Receipt,
  Billing,
  Notification,
  Welcome,
} from "./email-templates.js";
export type {
  EmailTemplateProps,
  VerifyEmailProps,
  MagicLinkProps,
  PasswordResetProps,
  InviteProps,
  ReceiptProps,
  BillingProps,
  NotificationProps,
  WelcomeProps,
} from "./email-templates.js";
