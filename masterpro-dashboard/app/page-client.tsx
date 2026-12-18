"use client";

import {
  type CommissionSimulation,
  simulateCommission,
  type SimulatorQuery,
  type SimulatorWorkedBy,
} from "@/lib/api";
import { facilityKeys, simulatorConfig, site } from "@/lib/config";
import {
  cn,
  formatCompactRupiah,
  formatRupiah,
  sanitizePriceDigits,
} from "@/lib/utils";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { type IconType } from "react-icons";
import { FaCircleUser, FaWhatsapp } from "react-icons/fa6";
import {
  LuArrowLeft,
  LuArrowRight,
  LuBadgeCheck,
  LuBuilding2,
  LuChevronLeft,
  LuChevronRight,
  LuGraduationCap,
  LuHandshake,
  LuLandmark,
  LuMenu,
  LuNetwork,
  LuScrollText,
  LuUserCheck,
  LuX,
} from "react-icons/lu";

gsap.registerPlugin(ScrollTrigger, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

const navLinks = [
  { href: "#program", id: "program", key: "navProgram" },
  { href: "#komisi", id: "komisi", key: "navCommission" },
  { href: "#simulator", id: "simulator", key: "navSimulator" },
  { href: "#jaringan", id: "jaringan", key: "navNetwork" },
  { href: "#fasilitas", id: "fasilitas", key: "navFacilities" },
] as const;

const facilityIcons: Record<(typeof facilityKeys)[number], IconType> = {
  notary: LuScrollText,
  banking: LuLandmark,
  transaction: LuHandshake,
  license: LuBadgeCheck,
  training: LuGraduationCap,
  connections: LuNetwork,
};

const facilityTitleKeys = {
  notary: "facilityNotaryTitle",
  banking: "facilityBankingTitle",
  transaction: "facilityTransactionTitle",
  license: "facilityLicenseTitle",
  training: "facilityTrainingTitle",
  connections: "facilityConnectionsTitle",
} as const;

const facilityTextKeys = {
  notary: "facilityNotaryText",
  banking: "facilityBankingText",
  transaction: "facilityTransactionText",
  license: "facilityLicenseText",
  training: "facilityTrainingText",
  connections: "facilityConnectionsText",
} as const;

const facilityAltKeys = {
  notary: "facilityNotaryAlt",
  banking: "facilityBankingAlt",
  transaction: "facilityTransactionAlt",
  license: "facilityLicenseAlt",
  training: "facilityTrainingAlt",
  connections: "facilityConnectionsAlt",
} as const;

/** Peta 6 ilustrasi flat-editorial seragam (.webp) di `public/images/facilities/`. */
const facilityImages: Record<(typeof facilityKeys)[number], string> = {
  notary: "/images/facilities/notary.webp",
  banking: "/images/facilities/banking.webp",
  transaction: "/images/facilities/transaction.webp",
  license: "/images/facilities/license.webp",
  training: "/images/facilities/training.webp",
  connections: "/images/facilities/connections.webp",
};

/**
 * Orkestrator Lenis + GSAP ScrollTrigger + Spotlight Pointer khusus landing `/` (DESIGN.md §7.3).
 * Hanya dipasang di `app/page.tsx` agar tidak memengaruhi halaman internal dashboard.
 */
function LandingMotionShell() {
  useEffect(() => {
    // Delegated cursor spotlight (21st.dev): menulis CSS custom properties tanpa React state.
    const supportsHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointerMove = (event: PointerEvent) => {
      const card =
        event.target instanceof Element ? event.target.closest<HTMLElement>("[data-spotlight]") : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      card.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
    };
    if (supportsHover) {
      document.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      return () => {
        if (supportsHover) document.removeEventListener("pointermove", onPointerMove);
      };
    }

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const onAnchorClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      const hash = target.getAttribute("href");
      if (!hash || hash === "#") return;
      const destination = document.querySelector(hash);
      if (!(destination instanceof HTMLElement)) return;
      event.preventDefault();
      lenis.scrollTo(destination, { offset: hash === "#atas" ? 0 : -84, duration: 1.0 });
      if (window.location.hash !== hash) {
        window.history.pushState(null, "", hash);
      }
    };
    document.addEventListener("click", onAnchorClick);

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // 1. Hero blur-fade-in entrance (21st.dev + high-end-visual-design)
      const heroItems = gsap.utils.toArray<HTMLElement>("[data-hero-stagger]");
      if (heroItems.length > 0) {
        gsap.from(heroItems, {
          y: 22,
          opacity: 0,
          filter: "blur(8px)",
          duration: 0.85,
          stagger: 0.08,
          ease: "expo.out",
          clearProps: "transform,opacity,filter",
        });
      }

      // 2. Hero blue property background parallax + curved organic collage + ornamental frame & twinkling stars
      const heroBg = document.querySelector<HTMLElement>("[data-hero-bg]");
      const heroSection = document.querySelector<HTMLElement>("#atas");
      if (heroBg && heroSection) {
        gsap.fromTo(
          heroBg,
          { scale: 1.07, yPercent: 0 },
          {
            scale: 1,
            yPercent: 10,
            ease: "none",
            scrollTrigger: {
              trigger: heroSection,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }

      const heroCollage = gsap.utils.toArray<HTMLElement>("[data-hero-collage]");
      if (heroCollage.length > 0) {
        gsap.from(heroCollage, {
          y: 26,
          scale: 0.94,
          opacity: 0,
          duration: 0.85,
          stagger: 0.08,
          delay: 0.14,
          ease: "expo.out",
          clearProps: "transform,opacity",
        });
      }

      const heroFrames = gsap.utils.toArray<SVGGeometryElement>("[data-hero-frame]");
      heroFrames.forEach((path, idx) => {
        const len = typeof path.getTotalLength === "function" ? path.getTotalLength() : 320;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.15,
          delay: 0.25 + idx * 0.12,
          ease: "power2.out",
          clearProps: "strokeDasharray,strokeDashoffset",
        });
      });

      const heroDashedFrame = document.querySelector<SVGGeometryElement>("[data-hero-frame-dashed]");
      if (heroDashedFrame) {
        gsap.from(heroDashedFrame, {
          opacity: 0,
          duration: 0.9,
          delay: 0.35,
          ease: "power2.out",
          clearProps: "opacity",
        });
      }

      // 4. Commission per-card proportional bar fill
      const commBars = gsap.utils.toArray<HTMLElement>("[data-commission-bar]");
      commBars.forEach((bar) => {
        const hostCard = bar.closest<HTMLElement>("[data-stack-card]") ?? bar;
        gsap.from(bar, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 0.9,
          ease: "expo.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: hostCard,
            start: "top 82%",
            once: true,
          },
        });
      });

      // 5. Simulator entrance
      const simBlocks = gsap.utils.toArray<HTMLElement>("[data-sim-reveal]");
      const simSection = document.querySelector<HTMLElement>("#simulator");
      if (simBlocks.length > 0 && simSection) {
        gsap.from(simBlocks, {
          y: 28,
          opacity: 0,
          duration: 0.78,
          stagger: 0.1,
          ease: "expo.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: simSection,
            start: "top 82%",
            once: true,
          },
        });
      }

      // 6. Network choreographed flow cascade: source -> branch draw -> output cards & count-up -> threshold & photo curtain
      const networkSection = document.querySelector<HTMLElement>("#jaringan");
      if (networkSection) {
        const heading = networkSection.querySelector<HTMLElement>("[data-network-heading]");
        const source = networkSection.querySelector<HTMLElement>("[data-network-source]");
        const arrow = networkSection.querySelector<HTMLElement>("[data-network-arrow]");
        const branches = gsap.utils.toArray<SVGPathElement>("[data-network-branch]", networkSection);
        const cards = gsap.utils.toArray<HTMLElement>("[data-network-card]", networkSection);
        const counters = gsap.utils.toArray<HTMLElement>("[data-network-count]", networkSection);
        const threshold = networkSection.querySelector<HTMLElement>("[data-network-threshold]");
        const thresholdBar = networkSection.querySelector<HTMLElement>("[data-network-threshold-bar]");
        const media = networkSection.querySelector<HTMLElement>("[data-network-media]");
        const photo = networkSection.querySelector<HTMLElement>("[data-network-img]");

        branches.forEach((path) => {
          const len = typeof path.getTotalLength === "function" ? path.getTotalLength() : 220;
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
        });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: networkSection,
            start: "top 78%",
            once: true,
          },
        });

        if (heading) {
          tl.from(
            heading,
            { y: 20, opacity: 0, duration: 0.55, ease: "expo.out", clearProps: "transform,opacity" },
            0,
          );
        }
        if (source) {
          tl.from(
            source,
            { y: 18, opacity: 0, duration: 0.55, ease: "expo.out", clearProps: "transform,opacity" },
            0.12,
          );
        }
        if (arrow) {
          tl.fromTo(
            arrow,
            { y: -4 },
            { y: 4, duration: 0.22, ease: "power2.out", yoyo: true, repeat: 1, clearProps: "transform" },
            0.22,
          );
        }
        if (branches.length > 0) {
          tl.to(branches, { strokeDashoffset: 0, duration: 0.52, ease: "power2.out" }, 0.28);
        }
        if (cards.length > 0) {
          tl.from(
            cards,
            {
              y: 18,
              opacity: 0,
              duration: 0.52,
              stagger: 0.08,
              ease: "expo.out",
              clearProps: "transform,opacity",
            },
            0.4,
          );
        }
        counters.forEach((el, idx) => {
          const target = Number(el.dataset.networkCount ?? "0");
          if (!Number.isFinite(target) || target <= 0) return;
          const state = { value: 0 };
          tl.to(
            state,
            {
              value: target,
              duration: 0.68,
              ease: "expo.out",
              onUpdate: () => {
                el.textContent = formatRupiah(state.value);
              },
              onComplete: () => {
                el.textContent = formatRupiah(target);
              },
            },
            0.42 + idx * 0.08,
          );
        });
        if (threshold) {
          tl.from(
            threshold,
            { y: 12, opacity: 0, duration: 0.45, ease: "expo.out", clearProps: "transform,opacity" },
            0.58,
          );
        }
        if (thresholdBar) {
          tl.from(
            thresholdBar,
            { scaleX: 0, duration: 0.65, ease: "expo.out", clearProps: "transform" },
            0.62,
          );
        }
        if (media) {
          tl.fromTo(
            media,
            { clipPath: "inset(8% 0% 8% 0% round 22px)", opacity: 0.7 },
            {
              clipPath: "inset(0% 0% 0% 0% round 22px)",
              opacity: 1,
              duration: 0.85,
              ease: "expo.out",
              clearProps: "clipPath,opacity",
            },
            0.18,
          );
        }
        if (photo) {
          tl.from(photo, { scale: 1.09, duration: 0.9, ease: "expo.out", clearProps: "transform" }, 0.18);
        }
      }

      // 7. Facilities reveal
      const facilityPanels = gsap.utils.toArray<HTMLElement>("[data-facility-panel]");
      const facilitiesSection = document.querySelector<HTMLElement>("#fasilitas");
      if (facilityPanels.length > 0 && facilitiesSection) {
        gsap.from(facilityPanels, {
          y: 24,
          opacity: 0,
          duration: 0.7,
          stagger: 0.05,
          ease: "expo.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: facilitiesSection,
            start: "top 82%",
            once: true,
          },
        });
      }

      // 8. Register steps stagger reveal
      const registerSteps = gsap.utils.toArray<HTMLElement>("[data-register-step]");
      const registerSection = document.querySelector<HTMLElement>("#daftar");
      if (registerSteps.length > 0 && registerSection) {
        gsap.from(registerSteps, {
          x: -14,
          opacity: 0,
          duration: 0.65,
          stagger: 0.09,
          ease: "expo.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: registerSection,
            start: "top 82%",
            once: true,
          },
        });
      }
    });

    // Desktop-only GSAP stacking compression, network photo micro-tilt & Parallax Footer Reveal
    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      const stackCards = gsap.utils.toArray<HTMLElement>("[data-stack-card]");
      stackCards.forEach((card, index) => {
        const nextCard = stackCards[index + 1];
        if (!nextCard) return;
        gsap.to(card, {
          scale: 0.95,
          opacity: 0.76,
          transformOrigin: "top center",
          ease: "none",
          scrollTrigger: {
            trigger: nextCard,
            start: "top 86%",
            end: "top 28%",
            scrub: true,
          },
        });
      });

      // Subtle opposite-direction parallax on angled CTA showcase cards
      const registerBanner = document.querySelector<HTMLElement>("#daftar");
      const ctaTiltA = document.querySelector<HTMLElement>("[data-cta-tilt-a]");
      const ctaTiltB = document.querySelector<HTMLElement>("[data-cta-tilt-b]");
      if (registerBanner && ctaTiltA) {
        gsap.fromTo(
          ctaTiltA,
          { yPercent: 8 },
          {
            yPercent: -8,
            ease: "none",
            scrollTrigger: {
              trigger: registerBanner,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }
      if (registerBanner && ctaTiltB) {
        gsap.fromTo(
          ctaTiltB,
          { yPercent: -10 },
          {
            yPercent: 10,
            ease: "none",
            scrollTrigger: {
              trigger: registerBanner,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          },
        );
      }

      // Parallax Footer Reveal + Oversized Wordmark Depth (ui-ux-pro-max Parallax Scroll)
      const footerEl = document.querySelector<HTMLElement>("[data-parallax-footer]");
      const footerContent = document.querySelector<HTMLElement>("[data-footer-parallax]");
      const footerWordmark = document.querySelector<HTMLElement>("[data-footer-wordmark]");
      if (footerEl && footerContent) {
        gsap.fromTo(
          footerContent,
          { yPercent: -10, opacity: 0.82 },
          {
            yPercent: 0,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: footerEl,
              start: "top bottom",
              end: "bottom bottom",
              scrub: true,
            },
          },
        );
      }
      if (footerEl && footerWordmark) {
        gsap.fromTo(
          footerWordmark,
          { yPercent: 14, opacity: 0.65 },
          {
            yPercent: 0,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: footerEl,
              start: "top bottom",
              end: "bottom bottom",
              scrub: true,
            },
          },
        );
      }

      const tiltTarget = document.querySelector<HTMLElement>("[data-network-tilt]");
      if (!tiltTarget || !supportsHover) return;
      const rotX = gsap.quickTo(tiltTarget, "rotationX", { duration: 0.45, ease: "power3.out" });
      const rotY = gsap.quickTo(tiltTarget, "rotationY", { duration: 0.45, ease: "power3.out" });
      const onMove = (event: PointerEvent) => {
        const rect = tiltTarget.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / rect.width - 0.5;
        const ny = (event.clientY - rect.top) / rect.height - 0.5;
        rotY(nx * 5);
        rotX(-ny * 5);
      };
      const onLeave = () => {
        rotX(0);
        rotY(0);
      };
      tiltTarget.addEventListener("pointermove", onMove, { passive: true });
      tiltTarget.addEventListener("pointerleave", onLeave);
      return () => {
        tiltTarget.removeEventListener("pointermove", onMove);
        tiltTarget.removeEventListener("pointerleave", onLeave);
        gsap.set(tiltTarget, { clearProps: "transform" });
      };
    });

    ScrollTrigger.refresh();

    return () => {
      if (supportsHover) document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("click", onAnchorClick);
      mm.revert();
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, []);

  return null;
}

/**
 * Header adaptif (Fluid Island Nav): menyatu di atas Hero, lalu berubah menjadi floating glass pill
 * saat scroll melewati Hero dengan penanda section aktif.
 */
function FloatingLandingHeader({ registerHref }: { registerHref: string }) {
  const t = useTranslations("landing");
  const [floating, setFloating] = useState(false);
  const [activeId, setActiveId] = useState<string>("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const hero = document.querySelector<HTMLElement>("#atas");
    if (!hero) return;

    const heroTrigger = ScrollTrigger.create({
      trigger: hero,
      start: "top top",
      end: "bottom 120px",
      onLeave: () => setFloating(true),
      onEnterBack: () => setFloating(false),
    });

    const sectionTriggers = navLinks.map(({ id }) => {
      const section = document.querySelector<HTMLElement>(`#${id}`);
      if (!section) return null;
      return ScrollTrigger.create({
        trigger: section,
        start: "top 45%",
        end: "bottom 45%",
        onEnter: () => setActiveId(id),
        onEnterBack: () => setActiveId(id),
      });
    });

    return () => {
      heroTrigger.kill();
      sectionTriggers.forEach((st) => st?.kill());
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-2.5 transition-all duration-300 sm:px-6 sm:pt-3">
      {mobileOpen && (
        <div
          aria-hidden
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 -z-10 bg-navy-950/35 backdrop-blur-xs lg:hidden"
        />
      )}
      <div
        className={cn(
          "mx-auto flex h-16 items-center justify-between gap-2 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] sm:gap-3 md:h-[70px]",
          floating
            ? "landing-nav-floating max-w-5xl rounded-full px-3.5 text-navy-900 sm:px-6"
            : "max-w-7xl border-b border-white/15 px-1 text-white",
        )}
      >
        <a
          href="#atas"
          className={cn(
            "shrink-0 rounded-sm",
            floating ? "focus-visible:outline-blue-600" : "focus-visible:outline-white",
          )}
        >
          <Image
            src={floating ? site.logo : site.logoWhite}
            alt={site.name}
            width={floating ? 1048 : 1640}
            height={floating ? 863 : 500}
            priority
            sizes="(max-width: 640px) 120px, 160px"
            className="h-8 w-auto object-contain sm:h-10"
          />
        </a>

        <nav className="hidden lg:block" aria-label={t("navLabel")}>
          <ul className="flex items-center gap-6 xl:gap-8">
            {navLinks.map(({ href, id, key }) => {
              const isActive = activeId === id;
              return (
                <li key={href}>
                  <a
                    href={href}
                    className={cn(
                      "rounded-sm text-sm font-semibold whitespace-nowrap transition-colors",
                      floating
                        ? isActive
                          ? "text-blue-600"
                          : "text-navy-900/75 hover:text-blue-600"
                        : isActive
                          ? "text-sky-300"
                          : "text-white/85 hover:text-sky-300",
                    )}
                  >
                    {t(key)}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <a
            href="/login"
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-bold whitespace-nowrap transition-colors sm:px-4",
              floating
                ? "border-slate-300 text-navy-900 hover:bg-blue-50"
                : "border-white/30 text-white hover:bg-white/15 focus-visible:outline-white",
            )}
          >
            <FaCircleUser className="size-4 shrink-0" aria-hidden />
            {t("navLogin")}
          </a>

          {floating && (
            <a
              href={registerHref}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-action hidden min-h-11 items-center gap-2 rounded-full bg-blue-600 px-4 text-sm font-bold whitespace-nowrap text-white hover:bg-blue-700 sm:inline-flex"
            >
              <FaWhatsapp className="size-4 shrink-0" aria-hidden />
              {t("heroCtaRegister")}
            </a>
          )}

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? t("navCloseMenu") : t("navMenu")}
            onClick={() => setMobileOpen((open) => !open)}
            className={cn(
              "flex size-11 items-center justify-center rounded-full border transition-colors lg:hidden",
              floating
                ? "border-slate-300 text-navy-900 hover:bg-blue-50"
                : "border-white/30 text-white hover:bg-white/15 focus-visible:outline-white",
            )}
          >
            {mobileOpen ? <LuX className="size-5" aria-hidden /> : <LuMenu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label={t("navLabel")}
          className="mx-auto mt-2 max-w-5xl rounded-2xl border border-slate-200 bg-white p-3 text-navy-900 shadow-popover lg:hidden"
        >
          <ul className="space-y-0.5">
            {navLinks.map(({ href, key }) => (
              <li key={href}>
                <a
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold hover:bg-blue-50"
                >
                  {t(key)}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={registerHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileOpen(false)}
            className="mt-2 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700"
          >
            <FaWhatsapp className="size-4 shrink-0" aria-hidden />
            {t("heroCtaRegister")}
          </a>
        </nav>
      )}
    </header>
  );
}

/**
 * Horizontal Expanding Accordion di desktop, grid 2 kolom di tablet, dan Horizontal Carousel 4:3
 * dengan snap lembut + tombol panah & titik navigasi di ponsel (< 640px).
 */
function FacilitiesAccordion() {
  const t = useTranslations("landing");
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const mq = window.matchMedia("(max-width: 639px)");
    if (!mq.matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number((entry.target as HTMLElement).dataset.facilityIndex);
            if (Number.isInteger(idx)) setActiveIndex(idx);
          }
        }
      },
      { root: track, threshold: 0.6 },
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSlide = (index: number) => {
    const clamped = Math.max(0, Math.min(facilityKeys.length - 1, index));
    setActiveIndex(clamped);
    const track = trackRef.current;
    const card = cardRefs.current[clamped];
    if (!track || !card) return;
    track.scrollTo({
      left: card.offsetLeft - track.offsetLeft - 8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <div className="mt-8 sm:mt-10">
      <div className="bezel-shell">
        <div
          ref={trackRef}
          data-lenis-prevent-horizontal
          data-lenis-prevent-touch
          className="bezel-core no-scrollbar flex snap-x snap-proximity scroll-px-2 gap-3 overflow-x-auto overscroll-x-contain bg-white/75 p-2 select-none sm:grid sm:grid-cols-2 sm:overflow-visible sm:overscroll-auto sm:select-auto lg:flex lg:h-[24rem] lg:flex-row"
        >
          {facilityKeys.map((key, index) => {
            const Icon = facilityIcons[key];
            const imageSrc = facilityImages[key];
            const isActive = index === activeIndex;
            return (
              <button
                key={key}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                type="button"
                data-facility-panel
                data-facility-index={index}
                aria-expanded={isActive}
                onMouseEnter={() => {
                  if (window.matchMedia("(min-width: 1024px)").matches) setActiveIndex(index);
                }}
                onFocus={() => {
                  if (window.matchMedia("(min-width: 1024px)").matches) setActiveIndex(index);
                }}
                onClick={() => {
                  if (window.matchMedia("(max-width: 639px)").matches) {
                    scrollToSlide(index);
                  } else {
                    setActiveIndex(index);
                  }
                }}
                className={cn(
                  "group relative isolate flex aspect-[4/3] w-[80vw] max-w-[20rem] shrink-0 snap-start cursor-pointer flex-col justify-between overflow-hidden rounded-[1.25rem] border p-5 text-left text-white transition-[flex-grow,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto sm:max-w-none sm:shrink sm:p-6 lg:aspect-auto lg:min-h-0",
                  isActive
                    ? "border-navy-800 bg-navy-950 shadow-popover lg:flex-[3.2]"
                    : "border-blue-100/80 bg-navy-900 shadow-card hover:border-sky-300/60 lg:flex-1",
                )}
              >
                <Image
                  src={imageSrc}
                  alt={t(facilityAltKeys[key])}
                  fill
                  draggable={false}
                  sizes="(min-width: 1024px) 42vw, (min-width: 640px) 48vw, 80vw"
                  className={cn(
                    "pointer-events-none -z-20 object-cover object-center transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]",
                    isActive ? "scale-100 opacity-100" : "scale-105 opacity-100 lg:opacity-45",
                  )}
                />
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-0 -z-10 transition-opacity duration-500",
                    isActive
                      ? "bg-linear-to-t from-navy-950/75 via-navy-950/15 via-32% to-transparent"
                      : "bg-linear-to-t from-navy-950/90 via-navy-950/35 via-38% to-transparent lg:from-navy-950/95 lg:via-navy-900/72 lg:to-navy-900/45",
                  )}
                />

                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl border transition-colors",
                    isActive
                      ? "border-white/25 bg-navy-950/65 text-sky-300"
                      : "border-white/15 bg-navy-950/55 text-white/90",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                </span>

                <div className="mt-auto">
                  <h3 className="font-display text-lg font-extrabold tracking-tight text-white sm:text-xl">
                    {t(facilityTitleKeys[key])}
                  </h3>
                  <p
                    className={cn(
                      "mt-1 max-w-sm text-xs leading-relaxed text-blue-100 sm:mt-1.5 sm:text-sm",
                      !isActive && "lg:hidden",
                    )}
                  >
                    {t(facilityTextKeys[key])}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kontrol navigasi mobile: titik indikator + tombol panah 44×44px */}
      <div className="mt-3 flex items-center justify-between gap-3 sm:hidden">
        <div className="flex items-center gap-1.5" role="tablist" aria-label={t("facilitiesTitle")}>
          {facilityKeys.map((key, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={t(facilityTitleKeys[key])}
                onClick={() => scrollToSlide(index)}
                className="flex h-11 min-w-5 items-center justify-center"
              >
                <span
                  className={cn(
                    "h-2 rounded-full transition-all duration-300",
                    isActive ? "w-6 bg-blue-600" : "w-2 bg-blue-200",
                  )}
                />
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t("facilitiesPrev")}
            disabled={activeIndex === 0}
            onClick={() => scrollToSlide(activeIndex - 1)}
            className="grid size-11 place-items-center rounded-full border border-blue-200 bg-white text-navy-900 shadow-card transition-colors hover:bg-blue-50 disabled:opacity-40"
          >
            <LuChevronLeft className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={t("facilitiesNext")}
            disabled={activeIndex === facilityKeys.length - 1}
            onClick={() => scrollToSlide(activeIndex + 1)}
            className="grid size-11 place-items-center rounded-full border border-blue-200 bg-white text-navy-900 shadow-card transition-colors hover:bg-blue-50 disabled:opacity-40"
          >
            <LuChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <p className="mt-1 text-xs text-slate-500 sm:hidden">{t("facilitiesMobileHint")}</p>
      <p className="mt-3 hidden text-xs text-slate-500 lg:block">{t("facilitiesHint")}</p>
    </div>
  );
}

/**
 * Bilah aksi cepat zona ibu jari khusus seluler (< 1024px, Fitts's Law):
 * muncul setelah melewati Hero dan otomatis bersembunyi saat section Daftar masuk layar.
 */
function MobileStickyCtaBar({ registerHref }: { registerHref: string }) {
  const t = useTranslations("landing");
  const [pastHero, setPastHero] = useState(false);
  const [inRegister, setInRegister] = useState(false);

  useEffect(() => {
    const hero = document.querySelector<HTMLElement>("#atas");
    const register = document.querySelector<HTMLElement>("#daftar");
    const triggers: ScrollTrigger[] = [];

    if (hero) {
      triggers.push(
        ScrollTrigger.create({
          trigger: hero,
          start: "top top",
          end: "bottom 140px",
          onLeave: () => setPastHero(true),
          onEnterBack: () => setPastHero(false),
        }),
      );
    }

    if (register) {
      triggers.push(
        ScrollTrigger.create({
          trigger: register,
          start: "top 90%",
          end: "bottom top",
          onEnter: () => setInRegister(true),
          onLeaveBack: () => setInRegister(false),
        }),
      );
    }

    return () => {
      triggers.forEach((st) => st.kill());
    };
  }, []);

  const visible = pastHero && !inRegister;

  return (
    <div
      aria-label={t("mobileBarLabel")}
      role="region"
      className={cn(
        "landing-mobile-bar fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 px-3 pt-2.5 shadow-popover backdrop-blur-md transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] lg:hidden",
        visible ? "translate-y-0" : "pointer-events-none translate-y-full",
      )}
    >
      <div className="mx-auto flex max-w-lg items-center gap-2.5">
        <a
          href="#simulator"
          tabIndex={visible ? 0 : -1}
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-navy-900 hover:bg-blue-50 sm:text-sm"
        >
          {t("mobileBarSimulator")}
        </a>
        <a
          href={registerHref}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={visible ? 0 : -1}
          className="landing-action inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 px-4 text-xs font-extrabold text-white hover:bg-blue-700 sm:text-sm"
        >
          <FaWhatsapp className="size-4 shrink-0" aria-hidden />
          <span>{t("heroCtaRegister")}</span>
        </a>
      </div>
    </div>
  );
}

const programStorySteps = [
  {
    badge: "programStep1Badge",
    title: "programStep1Title",
    text: "programStep1Text",
    alt: "programStep1Alt",
    image: "/images/program/01-daftar.webp",
  },
  {
    badge: "programStep2Badge",
    title: "programStep2Title",
    text: "programStep2Text",
    alt: "programStep2Alt",
    image: "/images/program/02-pelatihan.webp",
  },
  {
    badge: "programStep3Badge",
    title: "programStep3Title",
    text: "programStep3Text",
    alt: "programStep3Alt",
    image: "/images/program/03-diskusi.webp",
  },
  {
    badge: "programStep4Badge",
    title: "programStep4Title",
    text: "programStep4Text",
    alt: "programStep4Alt",
    image: "/images/program/04-listing.webp",
  },
  {
    badge: "programStep5Badge",
    title: "programStep5Title",
    text: "programStep5Text",
    alt: "programStep5Alt",
    image: "/images/program/05-komisi.webp",
  },
] as const;

/**
 * Konten wajib 1 (A3): Cara kerja program agen 5 tahap — GSAP Pinned Scroll Storytelling.
 * - Desktop (>= 1024px, no-preference): section di-pin dan mengalir mulus melewati 01..05 dengan
 *   5 layer ilustrasi pre-mounted (0% kedip), rel vertikal + bar horizontal tersinkronisasi, serta
 *   klik step/panah yang langsung menggulir ke posisi tahap terkait.
 * - Mobile (< 1024px) & reduced-motion: stepper interaktif bebas scroll-trap.
 */
function ProgramStorytellingSection() {
  const t = useTranslations("landing");
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const pinTriggerRef = useRef<ScrollTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      // Desktop (>= 1024px): Pinned Scroll Storytelling + subtle ambient float
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const st = ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: "+=300%",
          pin: true,
          pinSpacing: true,
          scrub: 0.45,
          anticipatePin: 1,
          onUpdate: (self) => {
            const p = self.progress;
            if (railRef.current) {
              railRef.current.style.transform = `scaleY(${p})`;
            }
            if (barRef.current) {
              barRef.current.style.transform = `scaleX(${Math.max(0.08, p)})`;
            }
            const nextIndex = Math.min(
              programStorySteps.length - 1,
              Math.floor(p * programStorySteps.length),
            );
            setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
          },
        });
        pinTriggerRef.current = st;

        const floatEl = section.querySelector<HTMLElement>("[data-program-float]");
        if (floatEl) {
          gsap.to(floatEl, {
            y: -6,
            duration: 3.2,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          });
        }

        ScrollTrigger.refresh();

        return () => {
          st.kill();
          pinTriggerRef.current = null;
        };
      });

      return () => {
        mm.revert();
      };
    },
    { scope: sectionRef },
  );

  // Sync progress bars when not in desktop pinned scroll mode (mobile / reduced-motion)
  useEffect(() => {
    if (pinTriggerRef.current) return;
    const verticalRatio = activeIndex / (programStorySteps.length - 1);
    const horizontalRatio = (activeIndex + 1) / programStorySteps.length;
    if (railRef.current) {
      railRef.current.style.transform = `scaleY(${verticalRatio})`;
    }
    if (barRef.current) {
      barRef.current.style.transform = `scaleX(${horizontalRatio})`;
    }
  }, [activeIndex]);

  const selectStep = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(programStorySteps.length - 1, nextIndex));
    setActiveIndex(clamped);

    const st = pinTriggerRef.current;
    if (st) {
      const span = st.end - st.start;
      const targetProgress =
        clamped === 0
          ? 0.02
          : clamped === programStorySteps.length - 1
            ? 0.96
            : (clamped + 0.2) / programStorySteps.length;
      window.scrollTo({ top: st.start + span * targetProgress, behavior: "smooth" });
    }
  };

  const activeStep = programStorySteps[activeIndex] ?? programStorySteps[0];

  return (
    <section
      id="program"
      ref={sectionRef}
      className="relative flex scroll-mt-20 items-center overflow-hidden bg-white py-10 sm:py-16 lg:min-h-dvh lg:py-20"
    >
      <div className="container-page w-full">
        <div className="grid items-center gap-5 sm:gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Kiri (Desktop): Judul Editorial Besar + Stepper Vertikal 01..05 */}
          <div className="hidden lg:order-1 lg:col-span-5 lg:block">
            <h2 className="font-display text-[clamp(2.5rem,5.4vw,4.1rem)] leading-[1.03] font-extrabold tracking-[-0.035em] text-navy-950">
              {t("programTitleLead")}
              <span className="block pb-1 font-accent leading-[1.1] font-medium text-blue-600 italic">
                {t("programTitleAccent")}
              </span>
            </h2>

            {/* Vertical Stepper dengan Rel Progres Biru GSAP */}
            <div className="relative mt-10 pl-9">
              <div
                aria-hidden
                className="absolute top-4 bottom-4 left-[8px] w-0.5 rounded-full bg-slate-200"
              >
                <div
                  ref={railRef}
                  className="h-full w-full origin-top rounded-full bg-blue-600 transition-transform duration-300 ease-out will-change-transform lg:transition-none"
                  style={{ transform: "scaleY(0)" }}
                />
              </div>

              <ol className="space-y-3 sm:space-y-3.5">
                {programStorySteps.map((step, index) => {
                  const isActive = index === activeIndex;
                  const isPast = index < activeIndex;
                  return (
                    <li key={step.badge} className="relative">
                      <button
                        type="button"
                        aria-current={isActive ? "step" : undefined}
                        onClick={() => selectStep(index)}
                        className="group relative flex min-h-12 w-full cursor-pointer items-start gap-3.5 py-1.5 text-left transition-colors focus-visible:rounded-lg focus-visible:outline-blue-600"
                      >
                        {/* Dot Node pada Rel Vertikal */}
                        <span
                          aria-hidden
                          className={cn(
                            "absolute top-3.5 -left-9 size-[18px] rounded-full transition-all duration-300",
                            isActive
                              ? "scale-110 bg-blue-600 ring-4 ring-blue-100"
                              : isPast
                                ? "bg-blue-600"
                                : "border-2 border-slate-300 bg-white group-hover:border-blue-500",
                          )}
                        />

                        <span
                          className={cn(
                            "mt-0.5 shrink-0 font-display text-base font-extrabold tabular-nums transition-colors sm:text-lg",
                            isActive
                              ? "text-blue-600"
                              : isPast
                                ? "text-navy-900"
                                : "text-slate-400 group-hover:text-navy-900",
                          )}
                        >
                          {t(step.badge)}
                        </span>

                        <span className="min-w-0 flex-1">
                          <span
                            className={cn(
                              "block font-display leading-snug font-extrabold tracking-tight transition-all duration-300",
                              isActive
                                ? "text-xl text-navy-950 sm:text-2xl"
                                : "text-base text-slate-400 group-hover:text-navy-900 sm:text-lg",
                            )}
                          >
                            {t(step.title)}
                          </span>

                          <span
                            className={cn(
                              "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
                              isActive ? "mt-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                            )}
                          >
                            <span className="overflow-hidden text-base leading-relaxed font-normal text-slate-600 sm:text-[1.0625rem]">
                              {t(step.text)}
                            </span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {/* Kanan (Desktop) / Utuh 1 Layar (Mobile): Judul + 5 Tab Horizontal + Ilustrasi 5-Layer + Keterangan Aktif */}
          <div className="lg:order-2 lg:col-span-7">
            <h2 className="mb-4 font-display text-[clamp(1.85rem,7.2vw,2.75rem)] leading-[1.08] font-extrabold tracking-[-0.03em] text-navy-950 lg:hidden">
              {t("programTitleLead")}{" "}
              <span className="inline-block pb-0.5 font-accent leading-[1.1] font-medium text-blue-600 italic">
                {t("programTitleAccent")}
              </span>
            </h2>

            {/* 5 Tab Bernomor Horizontal Khusus Mobile (< lg) — 1 Layar Utuh */}
            <div
              role="tablist"
              aria-label={t("programTitle")}
              className="mb-4 grid grid-cols-5 gap-1.5 lg:hidden"
            >
              {programStorySteps.map((step, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={step.badge}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectStep(index)}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-center rounded-xl font-display text-xs font-extrabold tabular-nums transition-colors focus-visible:outline-blue-600",
                      isActive
                        ? "bg-blue-600 text-white shadow-card"
                        : "bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700",
                    )}
                  >
                    {t(step.badge)}
                  </button>
                );
              })}
            </div>

            <div className="relative aspect-[16/10] w-full sm:aspect-[3/2]">
              <div data-program-float className="relative size-full will-change-transform">
                {programStorySteps.map((step, index) => {
                  const isActive = index === activeIndex;
                  const isPast = index < activeIndex;
                  return (
                    <div
                      key={step.image}
                      aria-hidden={!isActive}
                      className={cn(
                        "absolute inset-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform]",
                        isActive
                          ? "z-10 translate-y-0 scale-100 opacity-100"
                          : isPast
                            ? "pointer-events-none z-0 -translate-y-4 scale-[0.96] opacity-0"
                            : "pointer-events-none z-0 translate-y-4 scale-[0.96] opacity-0",
                      )}
                    >
                      <Image
                        src={step.image}
                        alt={t(step.alt)}
                        fill
                        sizes="(min-width: 1024px) 58vw, 100vw"
                        className="object-contain object-center select-none"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ringkasan Langkah Aktif Khusus Mobile (< lg) */}
            <div className="mt-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3.5 lg:hidden">
              <p className="font-display text-base font-extrabold tracking-tight text-navy-950">
                <span className="mr-2 text-blue-600 tabular-nums">{t(activeStep.badge)}</span>
                {t(activeStep.title)}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{t(activeStep.text)}</p>
            </div>
          </div>
        </div>

        {/* Bar Progres Horizontal Bawah (01 ━━━━ 05) + Tombol Bulat ← → */}
        <div className="mt-5 flex items-center gap-4 sm:mt-8 lg:mt-12">
          <span className="font-display text-base font-extrabold text-blue-600 tabular-nums">
            {t(activeStep.badge)}
          </span>
          <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              ref={barRef}
              className="h-full w-full origin-left rounded-full bg-blue-600 transition-transform duration-300 ease-out will-change-transform lg:transition-none"
              style={{ transform: "scaleX(0.2)" }}
            />
          </div>
          <span className="font-display text-base font-bold text-slate-400 tabular-nums">
            {t("programStep5Badge")}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={t("programPrevStep")}
              disabled={activeIndex === 0}
              onClick={() => selectStep(activeIndex - 1)}
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-slate-300 bg-white text-navy-900 transition-colors hover:border-navy-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <LuArrowLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label={t("programNextStep")}
              disabled={activeIndex === programStorySteps.length - 1}
              onClick={() => selectStep(activeIndex + 1)}
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-slate-300 bg-white text-navy-900 transition-colors hover:border-navy-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <LuArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const workers: SimulatorWorkedBy[] = ["agent", "company"];
const groupedNumber = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

type Outcome = {
  key: string;
  simulation?: CommissionSimulation;
  failed?: boolean;
};

/**
 * Simulator komisi visual (B9): memanggil GET /public/commission/simulate; tidak ada rumus komisi di browser.
 * Tata letak 2 kartu kiri–kanan bersih berfokus pada Estimasi Komisi Anda + 2 kartu sisi (tanpa rincian & tanpa leader).
 */
function SimulatorSectionCommissionSimulator() {
  const t = useTranslations("landing");
  const [digits, setDigits] = useState(String(simulatorConfig.defaultPrice));
  const [listingBy, setListingBy] = useState<SimulatorWorkedBy>("agent");
  const [closingBy, setClosingBy] = useState<SimulatorWorkedBy>("agent");
  const [retry, setRetry] = useState(0);
  const [outcome, setOutcome] = useState<Outcome>();

  const price = Number(digits || "0");
  const priceError =
    digits === "" || price < 1
      ? "simulatorPriceRequired"
      : price > simulatorConfig.maxPrice
        ? "simulatorPriceMax"
        : null;

  const query: SimulatorQuery = {
    price,
    listing_by: listingBy,
    closing_by: closingBy,
    listing_has_leader: false,
    closing_has_leader: false,
  };
  const key = JSON.stringify([query, retry]);

  useEffect(() => {
    if (priceError) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void simulateCommission(JSON.parse(key)[0] as SimulatorQuery, controller.signal)
        .then((simulation) => {
          if (!controller.signal.aborted) setOutcome({ key, simulation });
        })
        .catch(() => {
          if (!controller.signal.aborted) setOutcome({ key, failed: true });
        });
    }, simulatorConfig.debounceMs);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, priceError]);

  const current = !priceError && outcome?.key === key ? outcome : undefined;
  const simulation = current?.simulation;

  return (
    <div
      data-sim-reveal
      className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-card"
    >
      <div className="grid lg:grid-cols-12 lg:divide-x lg:divide-slate-200/80">
        {/* Kiri (Desktop) / Bawah (Mobile): Input Garis Bawah + Slider + 3 Preset + Toggle Pil Penuh */}
        <form
          className="space-y-4 p-4 sm:space-y-6 sm:p-8 lg:col-span-5 lg:p-9"
          onSubmit={(event) => event.preventDefault()}
          aria-label={t("simulatorFormLabel")}
        >
          <PriceField
            digits={digits}
            onChange={setDigits}
            errorKey={priceError}
            label={t("simulatorPriceLabel")}
            sliderLabel={t("simulatorSliderLabel")}
            presetGroupLabel={t("simulatorPresetGroup")}
            error={priceError ? t(priceError, { max: formatRupiah(simulatorConfig.maxPrice) }) : undefined}
          />
          <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-1 sm:gap-5">
            <SideFieldset
              name="listing"
              legend={t("simulatorListingLegend")}
              value={listingBy}
              onChange={setListingBy}
              labels={{
                agent: t("simulatorWorkedByAgent"),
                company: t("simulatorWorkedByCompany"),
              }}
            />
            <SideFieldset
              name="closing"
              legend={t("simulatorClosingLegend")}
              value={closingBy}
              onChange={setClosingBy}
              labels={{
                agent: t("simulatorWorkedByAgent"),
                company: t("simulatorWorkedByCompany"),
              }}
            />
          </div>
        </form>

        {/* Kanan (Desktop) / Atas (Mobile): Kotak Navy ESTIMASI KOMISI ANDA* langsung terlihat saat geser slider */}
        <div
          aria-live="polite"
          className="order-first flex flex-col justify-between border-b border-slate-200/80 p-4 sm:p-8 lg:order-none lg:col-span-7 lg:border-b-0 lg:p-9"
        >
          {simulation ? (
            <VisualResult simulation={simulation} />
          ) : priceError || current?.failed ? (
            <div
              role="alert"
              className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-blue-200 bg-blue-50/40 p-8 text-center text-sm text-slate-700"
            >
              <div className="space-y-4">
                <p>{t(priceError ?? "simulatorError")}</p>
                {current?.failed && (
                  <button
                    type="button"
                    className="landing-action rounded-full border border-blue-600 bg-white px-5 py-2.5 text-sm font-bold text-blue-700 hover:bg-blue-50"
                    onClick={() => setRetry((value) => value + 1)}
                  >
                    {t("simulatorRetry")}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <SimulatorSkeleton label={t("simulatorLoading")} />
          )}
        </div>
      </div>
    </div>
  );
}

function SimulatorSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-6">
      <span className="sr-only">{label}</span>
      <div className="landing-skeleton h-32 w-full rounded-2xl" />
      <div className="landing-skeleton h-6 w-full rounded-lg" />
      <div className="space-y-3 border-t border-slate-100 pt-5">
        <div className="landing-skeleton h-6 w-full rounded-lg" />
        <div className="landing-skeleton h-6 w-full rounded-lg" />
      </div>
      <div className="landing-skeleton h-3.5 w-1/2 rounded-full" />
    </div>
  );
}

function PriceField({
  digits,
  onChange,
  errorKey,
  label,
  sliderLabel,
  presetGroupLabel,
  error,
}: {
  digits: string;
  onChange: (value: string) => void;
  errorKey: string | null;
  label: string;
  sliderLabel: string;
  presetGroupLabel: string;
  error?: string;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const activeValue = Number(digits || "0");
  const clampedSlider = Math.min(
    simulatorConfig.sliderMax,
    Math.max(simulatorConfig.sliderMin, activeValue || simulatorConfig.defaultPrice),
  );

  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold text-navy-950">
        {label}
      </label>

      {/* Clean Underline Input Matching Reference */}
      <div
        className={cn(
          "mt-2 flex items-baseline border-b-2 pb-1.5 transition-colors",
          errorKey ? "border-danger" : "border-blue-600/80 focus-within:border-blue-600",
        )}
      >
        <span className="font-display text-2xl font-extrabold text-navy-950" aria-hidden>
          Rp
        </span>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          aria-invalid={Boolean(errorKey)}
          aria-describedby={error ? errorId : undefined}
          className="min-h-11 w-full bg-transparent pl-2 font-display text-2xl font-extrabold tracking-tight text-navy-950 tabular-nums outline-none sm:text-[1.65rem]"
          value={digits === "" ? "" : groupedNumber.format(Number(digits))}
          onChange={(event) => onChange(sanitizePriceDigits(event.target.value))}
        />
      </div>

      {/* Interactive Range Slider */}
      <div className="mt-3 py-1.5">
        <input
          type="range"
          aria-label={sliderLabel}
          min={simulatorConfig.sliderMin}
          max={simulatorConfig.sliderMax}
          step={simulatorConfig.sliderStep}
          value={clampedSlider}
          onChange={(event) => onChange(event.target.value)}
          className="landing-slider w-full"
        />
        <div className="mt-1.5 flex justify-between text-xs font-medium text-slate-500 tabular-nums">
          <span>{formatCompactRupiah(simulatorConfig.sliderMin)}</span>
          <span>{formatCompactRupiah(simulatorConfig.sliderMax)}</span>
        </div>
      </div>

      {/* 3 Clean Pill Presets (≥44px touch targets on mobile) */}
      <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label={presetGroupLabel}>
        {simulatorConfig.pricePresets.map((preset) => {
          const isSelected = activeValue === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(String(preset))}
              className={cn(
                "landing-action inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border px-2 text-xs font-bold whitespace-nowrap tabular-nums sm:min-h-10",
                isSelected
                  ? "border-blue-300 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700",
              )}
            >
              {formatCompactRupiah(preset)}
            </button>
          );
        })}
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-2 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function SideFieldset({
  name,
  legend,
  value,
  onChange,
  labels,
}: {
  name: string;
  legend: string;
  value: SimulatorWorkedBy;
  onChange: (value: SimulatorWorkedBy) => void;
  labels: {
    agent: string;
    company: string;
  };
}) {
  return (
    <fieldset className="space-y-1.5 sm:space-y-2.5">
      <legend className="text-xs font-bold text-navy-950 sm:text-sm">{legend}</legend>
      <div className="grid grid-cols-2 rounded-full bg-slate-100 p-1">
        {workers.map((option) => (
          <label
            key={option}
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-full px-1.5 text-xs font-bold transition-all duration-200 focus-within:ring-2 focus-within:ring-blue-600 sm:gap-2 sm:px-3 sm:text-sm",
              value === option
                ? "bg-navy-950 text-white shadow-sm"
                : "text-slate-600 hover:text-navy-950",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={`simulator-${name}`}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {option === "agent" ? (
              <LuUserCheck className="hidden size-4 shrink-0 sm:block" aria-hidden />
            ) : (
              <LuBuilding2 className="hidden size-4 shrink-0 sm:block" aria-hidden />
            )}
            <span className="truncate">{labels[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function VisualResult({ simulation }: { simulation: CommissionSimulation }) {
  const t = useTranslations("landing");
  const containerRef = useRef<HTMLDivElement>(null);
  const estimateRef = useRef<HTMLParagraphElement>(null);
  const prevTotalRef = useRef<number>(simulation.totals.agent);

  const { rates, totals } = simulation;

  useGSAP(
    () => {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const target = totals.agent;

      if (estimateRef.current) {
        if (reduced || prevTotalRef.current === target) {
          estimateRef.current.textContent = formatRupiah(target);
        } else {
          const state = { val: prevTotalRef.current };
          gsap.to(state, {
            val: target,
            duration: 0.42,
            ease: "power3.out",
            overwrite: true,
            onUpdate: () => {
              if (estimateRef.current) {
                estimateRef.current.textContent = formatRupiah(Math.round(state.val));
              }
            },
            onComplete: () => {
              if (estimateRef.current) {
                estimateRef.current.textContent = formatRupiah(target);
              }
            },
          });
        }
      }
      prevTotalRef.current = target;

      if (reduced) return;
      const values = containerRef.current?.querySelectorAll("[data-sim-value]");
      if (values && values.length > 0) {
        gsap.fromTo(
          values,
          { y: 4, opacity: 0.5 },
          {
            y: 0,
            opacity: 1,
            duration: 0.32,
            stagger: 0.025,
            ease: "expo.out",
            clearProps: "transform,opacity",
          },
        );
      }
    },
    { dependencies: [simulation], scope: containerRef },
  );

  return (
    <div ref={containerRef} className="flex h-full flex-col justify-between gap-4 sm:gap-6">
      <div className="space-y-4 sm:space-y-6">
        {/* 1. Kotak MVP Sorotan Utama: ESTIMASI KOMISI ANDA* (Editorial Precision Navy) */}
        <div
          data-spotlight
          className="spotlight-card-dark relative isolate overflow-hidden rounded-2xl border border-white/12 bg-linear-to-br from-navy-950 via-[#081F52] to-[#0E317D] px-5 py-5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_36px_rgba(7,23,55,0.22)] sm:px-8 sm:py-7"
        >
          <p className="text-[11px] font-bold tracking-[0.16em] text-sky-300 uppercase">
            {t("simulatorEstimateLabel")}
          </p>
          <p
            ref={estimateRef}
            className="mt-2 font-display text-[clamp(2.15rem,7.5vw,4rem)] leading-[1.03] font-extrabold tracking-[-0.035em] break-words text-white tabular-nums sm:mt-2.5"
          >
            {formatRupiah(totals.agent)}
          </p>
          <p className="mt-3.5 border-t border-white/12 pt-2.5 text-xs font-medium tracking-[0.01em] text-sky-100/80 sm:mt-5 sm:pt-3.5">
            {t("simulatorTaxNote")}
          </p>
        </div>

        {/* 2. Baris Komisi Kotor (3%) */}
        <div className="flex items-baseline justify-between gap-4 border-b border-slate-200/80 pb-3.5 sm:pb-5">
          <span className="font-display text-sm font-bold text-navy-950 sm:text-lg">
            {t("commissionGrossLabel", { percent: rates.gross_percent })}
          </span>
          <span
            data-sim-value
            className="font-display text-base font-extrabold text-navy-950 tabular-nums sm:text-xl"
          >
            {formatRupiah(simulation.gross_commission)}
          </span>
        </div>

        {/* 3. Dua Baris Sisi Bersih Tanpa Kotak (Sisi Listing & Sisi Closing) */}
        <dl className="space-y-2.5 sm:space-y-4">
          {simulation.sides.map((side) => {
            const sidePercent =
              side.side === "closing" ? rates.closing_side_percent : rates.listing_side_percent;
            const isAgent = side.worked_by === "agent";
            return (
              <div key={side.side} className="flex flex-wrap items-baseline justify-between gap-2">
                <dt className="flex items-center gap-2 font-display text-sm font-bold text-navy-950 sm:gap-2.5 sm:text-lg">
                  <span
                    aria-hidden
                    className={cn(
                      "size-2 shrink-0 rounded-full sm:size-2.5",
                      isAgent ? "bg-blue-600" : "bg-slate-300",
                    )}
                  />
                  <span>
                    {t(side.side === "closing" ? "simulatorSideClosing" : "simulatorSideListing", {
                      percent: sidePercent,
                    })}
                  </span>
                </dt>
                <dd
                  data-sim-value
                  className={cn(
                    "font-display tabular-nums",
                    isAgent
                      ? "text-base font-extrabold text-blue-600 sm:text-xl"
                      : "text-xs font-semibold text-slate-400 sm:text-sm",
                  )}
                >
                  {isAgent ? formatRupiah(side.agent) : t("simulatorSideCompanyNote")}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>

      {/* 4. Catatan Singkat Bawah */}
      <p className="pt-1 text-xs text-slate-500 sm:pt-2 sm:text-sm">{t("simulatorDisclaimer")}</p>
    </div>
  );
}

export {
  FacilitiesAccordion,
  FloatingLandingHeader,
  LandingMotionShell,
  MobileStickyCtaBar,
  ProgramStorytellingSection,
  SimulatorSectionCommissionSimulator,
};
