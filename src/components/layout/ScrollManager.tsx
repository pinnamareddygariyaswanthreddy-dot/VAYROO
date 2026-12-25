import { useEffect } from "react";
import { useLocation } from "react-router";

export function ScrollManager() {
  const { pathname, state } = useLocation();
  useEffect(() => {
    const section = (state as { section?: string } | null)?.section;
    if (section) {
      const timer = window.setTimeout(() => {
        const el = document.getElementById(section);
        if (el) el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }, 80);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, state]);
  return null;
}
