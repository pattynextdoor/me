"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function CustomCursor() {
  const pathname = usePathname();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    const root = document.documentElement;
    const dot = document.querySelector<HTMLElement>(".pointer-dot")!;
    const ring = document.querySelector<HTMLElement>(".pointer-ring")!;
    const motion = document.querySelector("#motion");
    const enabled = matchMedia(
      "(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)",
    );
    let x = 0,
      y = 0,
      ringX = 0,
      ringY = 0,
      frame: number | undefined,
      last: number | undefined;

    function hide() {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = last = undefined;
      root.classList.remove("tracking");
      dot.classList.remove("pressed");
    }

    function follow(now: number) {
      // Match the original 15% catch-up per frame at 60 Hz, then sleep at rest.
      const amount = last === undefined ? 0.15 : 1 - 0.85 ** ((now - last) * 0.06);
      ringX += (x - ringX) * amount;
      ringY += (y - ringY) * amount;
      if (Math.abs(x - ringX) + Math.abs(y - ringY) < 0.25) {
        ringX = x;
        ringY = y;
        frame = last = undefined;
      } else {
        last = now;
        frame = requestAnimationFrame(follow);
      }
      ring.style.transform = `translate(${ringX}px,${ringY}px)`;
    }

    function hover(event: PointerEvent) {
      ring.classList.toggle(
        "over",
        event.target instanceof Element &&
          !!event.target.closest(
            "a,button:enabled,[role='button'],input,textarea,select,[data-cursor-hover]",
          ),
      );
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !enabled.matches || motion?.hasAttribute("data-paused"))
        return;
      x = event.clientX;
      y = event.clientY;
      dot.style.transform = `translate(${x}px,${y}px)`;
      if (!root.classList.contains("tracking")) {
        ringX = x;
        ringY = y;
        hover(event);
        root.classList.add("tracking");
      }
      if (frame === undefined) frame = requestAnimationFrame(follow);
    }

    document.addEventListener("pointermove", move, { signal });
    document.addEventListener("pointerover", hover, { signal });
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (event.pointerType !== "mouse") hide();
        else dot.classList.add("pressed");
      },
      { signal },
    );
    document.addEventListener("pointerup", () => dot.classList.remove("pressed"), { signal });
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Tab") hide();
      },
      { signal },
    );
    root.addEventListener("pointerleave", hide, { signal });
    document.addEventListener("pointercancel", hide, { signal });
    document.addEventListener("visibilitychange", hide, { signal });
    window.addEventListener("blur", hide, { signal });
    enabled.addEventListener("change", hide, { signal });
    motion?.addEventListener("change", hide, { signal });

    return () => {
      controller.abort();
      hide();
    };
  }, [pathname]);
  return (
    <>
      <div className="pointer-ring" aria-hidden="true" />
      <div className="pointer-dot" aria-hidden="true" />
    </>
  );
}
