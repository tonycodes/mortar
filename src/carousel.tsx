import {
  Children,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
} from "react";
import { ChevronLeft, ChevronRight } from "./icons.js";
import { componentRoot, cx } from "./internal.js";
import { Button } from "./primitives.js";

const reducedMotion = () =>
  typeof matchMedia === "function" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Slides in a scroll-snapping row, for testimonials, product images and logo
 * strips, following the WAI-ARIA APG carousel pattern. Every slide is
 * rendered, so the height never changes; swiping, trackpad scrolling and the
 * previous and next buttons move between them. Autoplay is off by default.
 */
export function Carousel({
  label,
  children,
  perView = 1,
  pickers = false,
  autoplay,
  id,
  className,
}: {
  /** Accessible name of the carousel, such as "Customer stories". */
  label: string;
  /** One child per slide. */
  children: ReactNode;
  /** Slides shown at once on wide screens; narrower screens show fewer. */
  perView?: 1 | 2 | 3 | 4;
  /** Shows a button for each slide position under the slides. */
  pickers?: boolean;
  /**
   * Milliseconds between slides, to rotate them automatically. Off by default.
   * Adds a pause button; rotation pauses while the pointer or focus is inside
   * and stays off when the user prefers reduced motion.
   */
  autoplay?: number;
  id?: string;
  /** On the root element. */
  className?: string;
}) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const viewportId = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState<number>(perView);
  const [playing, setPlaying] = useState(!!autoplay);
  const [held, setHeld] = useState(false);
  const [announce, setAnnounce] = useState("");
  const last = Math.max(0, count - Math.min(shown, count));
  const latest = useRef({ index, last });
  latest.current = { index, last };

  // The first slide at the start edge, and how many fit, from the layout.
  const measure = useCallback(() => {
    const view = viewport.current;
    const items = view ? (Array.from(view.children) as HTMLElement[]) : [];
    if (!view || !items.length) return;
    const rtl = getComputedStyle(view).direction === "rtl";
    const box = view.getBoundingClientRect();
    const edge = rtl ? box.right : box.left;
    let best = 0;
    let distance = Infinity;
    items.forEach((item, i) => {
      const r = item.getBoundingClientRect();
      const d = Math.abs((rtl ? r.right : r.left) - edge);
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    const width = items[0].getBoundingClientRect().width;
    const fit = width ? Math.max(1, Math.round(box.width / width)) : 1;
    // Scrolled to the end: the last page counts as reached.
    const end =
      Math.abs(view.scrollLeft) + view.clientWidth >= view.scrollWidth - 2;
    setShown(fit);
    setIndex(end ? Math.max(0, items.length - fit) : best);
  }, []);

  useEffect(() => {
    measure();
    const view = viewport.current;
    if (!view || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    return () => observer.disconnect();
  }, [measure, count]);

  const frame = useRef(0);
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(measure);
  };

  const goTo = useCallback((target: number, user: boolean) => {
    const view = viewport.current;
    const slide = view?.children[target] as HTMLElement | undefined;
    if (!view || !slide) return;
    const rtl = getComputedStyle(view).direction === "rtl";
    const a = slide.getBoundingClientRect();
    const b = view.getBoundingClientRect();
    view.scrollBy({
      left: rtl ? a.right - b.right : a.left - b.left,
      behavior: reducedMotion() ? "auto" : "smooth",
    });
    setIndex(target);
    if (user) setAnnounce(`Slide ${target + 1} of ${view.children.length}`);
  }, []);
  const step = useCallback(
    (direction: 1 | -1, user: boolean) => {
      const { index: at, last: end } = latest.current;
      goTo(
        direction === 1 ? (at >= end ? 0 : at + 1) : at <= 0 ? end : at - 1,
        user,
      );
    },
    [goTo],
  );

  // Autoplay is off under reduced motion until the user presses Play.
  useEffect(() => {
    if (autoplay && reducedMotion()) setPlaying(false);
  }, [autoplay]);
  const rotating = !!autoplay && playing && !held && count > 1;
  useEffect(() => {
    if (!rotating) return;
    const timer = setInterval(() => step(1, false), autoplay);
    return () => clearInterval(timer);
  }, [rotating, autoplay, step]);

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null))
      setHeld(false);
  };
  return (
    <section
      {...componentRoot("Carousel")}
      id={id}
      className={cx("m-carousel", className)}
      aria-roledescription="carousel"
      aria-label={label}
      style={{ "--m-carousel-per-view": perView } as CSSProperties}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={onBlur}
    >
      {count > 1 && (
        <div className="m-carousel-controls">
          {autoplay !== undefined && (
            <Button
              variant="secondary"
              className="m-carousel-rotation"
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? "Pause slides" : "Play slides"}
            </Button>
          )}
          <Button
            variant="secondary"
            iconOnly
            icon={<ChevronLeft />}
            aria-controls={viewportId}
            onClick={() => step(-1, true)}
          >
            Previous slide
          </Button>
          <Button
            variant="secondary"
            iconOnly
            icon={<ChevronRight />}
            aria-controls={viewportId}
            onClick={() => step(1, true)}
          >
            Next slide
          </Button>
        </div>
      )}
      <div
        ref={viewport}
        id={viewportId}
        className="m-carousel-viewport"
        // Reachable by keyboard, so arrow keys can scroll it.
        tabIndex={0}
        onScroll={onScroll}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            className="m-carousel-slide"
          >
            {slide}
          </div>
        ))}
      </div>
      {pickers && count > 1 && (
        <div className="m-carousel-pickers" role="group" aria-label="Slides">
          {Array.from({ length: last + 1 }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Slide ${i + 1}`}
              aria-controls={viewportId}
              aria-current={i === index || undefined}
              onClick={() => goTo(i, true)}
            />
          ))}
        </div>
      )}
      <p className="m-sr-only" aria-live={rotating ? "off" : "polite"}>
        {announce}
      </p>
    </section>
  );
}
