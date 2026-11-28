import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export function Reveal({ children, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          el.classList.add("is-visible");
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn("reveal", className)}>
      {children}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, sub, center = true, tone = "dark" }) {
  return (
    <div className={cn("mb-10 max-w-2xl", center && "mx-auto text-center")}>
      {eyebrow && (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-saffron">
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          "text-2xl font-bold sm:text-3xl",
          tone === "dark" ? "text-navy" : "text-navy-foreground",
        )}
      >
        {title}
      </h2>
      <span
        aria-hidden
        className={cn("mt-3 block h-1 w-14 rounded-full bg-saffron", center && "mx-auto")}
      />
      {sub && (
        <p
          className={cn(
            "mt-4",
            tone === "dark" ? "text-muted-foreground" : "text-navy-foreground/80",
          )}
        >
          {sub}
        </p>
      )}
    </div>
  );
}
