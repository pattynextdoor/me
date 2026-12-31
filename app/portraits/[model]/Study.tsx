"use client";
import { useEffect, useRef } from "react";
import { loadPortrait } from "@/components/portraits/gallery";

export default function Study({
  model,
  image,
  alt,
}: {
  model: string;
  image: string;
  alt: string;
}) {
  const stage = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    const button = stage.current!;
    const canvas = button.querySelector("canvas")!;
    if (canvas.getContext("webgl2", { alpha: true, antialias: true })) {
      loadPortrait(canvas, model, null, controller.signal)
        .then(() => {
          if (controller.signal.aborted) return;
          button.classList.add("live");
          document.querySelector<HTMLButtonElement>("#card")?.removeAttribute("disabled");
        })
        .catch((error) => {
          if (!controller.signal.aborted) console.error(error);
        });
    }
    return () => controller.abort();
  }, [model]);
  return (
    <button className="stage" ref={stage} type="button" disabled aria-label={alt}>
      <img src={image} alt={alt} />
      <span className="shadow" />
      <canvas aria-label={alt} />
    </button>
  );
}
