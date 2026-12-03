import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { componentRoot, cx } from "./internal.js";

/**
 * A page size keyword or length, such as `A4`, `Letter`, `80mm`,
 * `A4 portrait` or `80mm 200mm`. Anything else is ignored so a value cannot
 * inject CSS.
 */
const PAGE_SIZE =
  /^(?:[a-z]\d|letter|legal|tabloid|ledger|\d+(?:\.\d+)?(?:mm|cm|in|pt|px))(?:\s+(?:portrait|landscape|\d+(?:\.\d+)?(?:mm|cm|in|pt|px)))?$/i;

function pageSizeValue(pageSize: string | undefined): string | undefined {
  if (!pageSize) return undefined;
  const value = pageSize.trim().replace(/\s+/g, " ");
  return PAGE_SIZE.test(value) ? value : undefined;
}

function subscribeToPrintMedia(onStoreChange: () => void) {
  const media = window.matchMedia("print");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function printMediaMatches() {
  return window.matchMedia("print").matches;
}

export interface PrintRootProps {
  children: ReactNode;
  className?: string;
  /**
   * `@page` size, for example `"A4"` or `"80mm"`. A value that is not a page
   * size is ignored. When several active roots set one, the last in document
   * order wins.
   */
  pageSize?: string;
  /**
   * Whether this region prints. Defaults to true, so a page with one root
   * needs nothing else. When several roots are mounted, set `active={false}`
   * on every region that should stay hidden with the rest of the page.
   * Active roots print in document order.
   */
  active?: boolean;
}

/**
 * Prints one region of the page and hides the rest: the shell, navigation and
 * toasts. On screen it is an ordinary flow container. While printing, each
 * active root is portalled to the document body so an overflow container
 * cannot clip it, and the print rules give it the light paper and ink.
 */
export function PrintRoot({
  children,
  className,
  pageSize,
  active = true,
}: PrintRootProps) {
  const printing = useSyncExternalStore(
    subscribeToPrintMedia,
    printMediaMatches,
    () => false,
  );
  const size = active ? pageSizeValue(pageSize) : undefined;
  const node = (
    <div
      {...componentRoot("PrintRoot")}
      className={cx("m-print-root", className)}
      data-print={active ? true : undefined}
      data-page-size={size}
    >
      {size ? (
        <style data-m-print-page="">{`@page { size: ${size}; }`}</style>
      ) : null}
      {children}
    </div>
  );
  if (printing && active) return createPortal(node, document.body);
  return node;
}
