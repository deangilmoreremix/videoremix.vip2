import React from "react";
import { useInView } from "react-intersection-observer";

type RevealProps = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li" | "section";
};

/** Fades and lifts its children in once, when they scroll into view. */
export const Reveal: React.FC<RevealProps> = ({ children, className = "", delay = 0, as = "div" }) => {
  const { ref, inView } = useInView({ triggerOnce: true, rootMargin: "0px 0px -8% 0px" });
  const Tag = as as React.ElementType;
  return (
    <Tag
      ref={ref}
      data-in={inView}
      className={`lp-reveal ${className}`}
      style={{ "--lp-delay": `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
};
