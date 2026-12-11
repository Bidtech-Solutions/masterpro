"use client";

import { type KeyboardEvent, type ReactNode, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

export const propertyMenuId = "property-listing-menu";

type Alignment = "start" | "end";

export function getPropertyMenuPosition(
  anchor: Pick<DOMRect, "top" | "right" | "bottom" | "left">,
  menu: { width: number; height: number },
  viewport: { width: number; height: number },
  align: Alignment,
) {
  const gap = 6;
  const margin = 8;
  const spaceBelow = viewport.height - anchor.bottom - gap - margin;
  const spaceAbove = anchor.top - gap - margin;
  const placeAbove = menu.height > spaceBelow && spaceAbove > spaceBelow;
  const maxHeight = Math.max(0, placeAbove ? spaceAbove : spaceBelow);
  const requestedLeft = align === "end" ? anchor.right - menu.width : anchor.left;

  return {
    top: placeAbove ? anchor.top - gap - Math.min(menu.height, maxHeight) : anchor.bottom + gap,
    left: Math.max(margin, Math.min(requestedLeft, viewport.width - menu.width - margin)),
    maxHeight,
  };
}

interface Props {
  anchor: HTMLButtonElement;
  align: Alignment;
  label: string;
  onClose: () => void;
  children: ReactNode;
}

export function PropertyMenuPopover({ anchor, align, label, onClose, children }: Props) {
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;

    const position = () => {
      menu.style.maxHeight = "";
      const { top, left, maxHeight } = getPropertyMenuPosition(
        anchor.getBoundingClientRect(),
        { width: menu.offsetWidth, height: menu.offsetHeight },
        { width: document.documentElement.clientWidth, height: window.innerHeight },
        align,
      );
      menu.style.maxHeight = `${maxHeight}px`;
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
      menu.style.visibility = "visible";
    };

    function closeOnOutsidePress(event: PointerEvent) {
      if (event.target instanceof Node && !anchor.contains(event.target) && !menu?.contains(event.target)) {
        onClose();
      }
    }

    function closeOnScroll(event: Event) {
      if (!(event.target instanceof Node && menu?.contains(event.target))) {
        onClose();
      }
    }

    position();
    const initialItem = menu.querySelector<HTMLButtonElement>('[aria-checked="true"], [role="menuitem"]');
    (initialItem ?? menu.querySelector("button"))?.focus({ preventScroll: true });

    document.addEventListener("pointerdown", closeOnOutsidePress);
    window.addEventListener("scroll", closeOnScroll, { capture: true, passive: true });
    window.addEventListener("resize", position);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", position);
    };
  }, [anchor, align, onClose]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      anchor.focus({ preventScroll: true });
      onClose();
      return;
    }

    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"),
    );
    if (!buttons.length) return;

    const currentIndex = buttons.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = 0;
    if (event.key === "End") {
      nextIndex = buttons.length - 1;
    } else if (event.key === "ArrowDown") {
      nextIndex = (currentIndex + 1) % buttons.length;
    } else if (event.key === "ArrowUp") {
      nextIndex = currentIndex <= 0 ? buttons.length - 1 : currentIndex - 1;
    }
    buttons[nextIndex]?.focus({ preventScroll: true });
  }

  return createPortal(
    <div
      ref={menuRef}
      id={propertyMenuId}
      role="menu"
      aria-label={label}
      onKeyDown={handleKeyDown}
      className="invisible fixed z-50 w-36 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg ring-1 ring-black/5"
    >
      {children}
    </div>,
    document.body,
  );
}
