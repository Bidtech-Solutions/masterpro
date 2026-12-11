"use client";

import { useEffect } from "react";

export function LandingReveal() {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (isIntersecting) {
          target.setAttribute("data-landing-reveal", "shown");
          observer.unobserve(target);
        }
      }
    });

    for (const section of document.querySelectorAll("[data-landing-reveal]")) {
      if (section.getBoundingClientRect().top >= window.innerHeight) {
        observer.observe(section);
      }
    }

    return () => observer.disconnect();
  }, []);

  return null;
}
