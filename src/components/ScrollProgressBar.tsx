import React, { useEffect, useRef, useState } from "react";

interface ScrollProgressBarProps {
  topOffset?: number;
}

/**
 * A thin bar showing how far down the page you are. The bar is scaled through a
 * ref inside one requestAnimationFrame per scroll burst, so scrolling never
 * triggers a React render; React state only changes when the bar appears or
 * disappears (after the first 300px).
 */
const ScrollProgressBar: React.FC<ScrollProgressBarProps> = ({ topOffset = 0 }) => {
  const barRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setIsVisible((was) => (y > 300) === was ? was : y > 300);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${progress})`;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="fixed left-0 right-0 h-1 bg-gradient-to-r from-primary-600 via-primary-400 to-secondary-500 z-50 origin-left"
      style={{ top: `${topOffset}px`, transform: "scaleX(0)" }}
    />
  );
};

export default ScrollProgressBar;
