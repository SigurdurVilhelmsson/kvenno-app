import { useEffect, useRef, useState, type ReactNode } from 'react';

interface ScrollBoxProps {
  /** What the box holds, for a screen reader: a label, or the id of a heading that names it. */
  label?: string;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}

/**
 * A box around a wide table. While the table is wider than the box, the box can be reached with
 * Tab and scrolled with the arrow keys; otherwise it is no stop at all. Some browsers do this by
 * themselves, Safari does not.
 */
export function ScrollBox({ label, labelledBy, className = '', children }: ScrollBoxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const measure = () => setWide(box.scrollWidth > box.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`overflow-x-auto ${className}`.trim()}
      {...(wide
        ? { tabIndex: 0, role: 'region', 'aria-label': label, 'aria-labelledby': labelledBy }
        : {})}
    >
      {children}
    </div>
  );
}
