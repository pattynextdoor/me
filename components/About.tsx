"use client";
import { useEffect, useState } from "react";
import Halo from "./Halo";
import "./about.css";

export default function About() {
  const [color, setColor] = useState(false);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const peek = document.querySelector<HTMLElement>("#peek")!;
    const mediaQuery = matchMedia("(prefers-reduced-motion: reduce)");
    const clip = document.querySelector<HTMLVideoElement>("#fighting")!;
    const motion = document.querySelector("#motion")!;
    function playClip() {
      clip.play().catch((error) => {
        if (error.name !== "AbortError" && error.name !== "NotAllowedError") console.error(error);
      });
    }
    let active: HTMLButtonElement | null = null,
      pinned = false;
    function close() {
      if (active?.dataset.art === clip.id) {
        clip.pause();
        if (clip.currentTime) clip.currentTime = 0;
      }
      active?.setAttribute("aria-expanded", "false");
      active = null;
      pinned = false;
      peek.classList.remove("open");
    }
    function show(button: HTMLButtonElement, event?: PointerEvent) {
      const paused = mediaQuery.matches || motion.hasAttribute("data-paused");
      if (active !== button) {
        close();
        active = button;
        const art = button.dataset.art;
        for (const media of peek.querySelectorAll<HTMLElement>("img, video"))
          media.hidden = media.id !== art;
        peek.classList.toggle("tank", art === "aquarium");
        peek.classList.toggle("game", art === clip.id);
        if (art === clip.id && !paused) playClip();
        button.setAttribute("aria-expanded", "true");
      }
      const box = button.getBoundingClientRect();
      const follow = event?.pointerType === "mouse" && !paused;
      const x = follow ? event.clientX : box.left + box.width / 2;
      const y = follow ? event.clientY : box.top + box.height / 2;
      const above = box.top > 240 || box.top > innerHeight - box.bottom;
      const space = above ? box.top : innerHeight - box.bottom;
      const ratio =
        button.dataset.art === clip.id ? 16 / 9 : button.dataset.art === "aquarium" ? 4 / 3 : 0.8;
      peek.style.maxWidth = `${Math.max(110, (space - 42) * ratio)}px`;
      const width = peek.offsetWidth,
        height = peek.offsetHeight;
      const rightEdge = innerWidth - width - 18;
      const left =
        innerWidth <= 730 && !follow ? rightEdge : Math.max(18, Math.min(rightEdge, x - width / 2));
      const top = Math.max(
        18,
        Math.min(innerHeight - height - 18, above ? box.top - height - 20 : box.bottom + 20),
      );
      peek.style.transform = `translate(${left}px,${top}px)`;
      peek.style.setProperty("--ry", `${((x - box.left) / box.width) * 20 - 10}deg`);
      peek.style.setProperty("--rx", `${8 - ((y - box.top) / box.height) * 16}deg`);
      peek.classList.add("open");
    }
    for (const button of document.querySelectorAll<HTMLButtonElement>(".bio-detail")) {
      button.addEventListener(
        "pointermove",
        (event) => {
          if (!pinned && event.pointerType === "mouse") show(button, event);
        },
        { signal },
      );
      button.addEventListener(
        "pointerleave",
        () => {
          if (!pinned && active === button) close();
        },
        { signal },
      );
      button.addEventListener(
        "focus",
        () => {
          if (button.matches(":focus-visible")) show(button);
        },
        { signal },
      );
      button.addEventListener(
        "blur",
        () => {
          if (active === button) close();
        },
        { signal },
      );
      button.addEventListener(
        "click",
        () => {
          if (active === button && pinned) {
            close();
            return;
          }
          show(button);
          if (button.dataset.art === clip.id && clip.paused && !motion.hasAttribute("data-paused"))
            playClip();
          pinned = true;
        },
        { signal },
      );
    }
    window.addEventListener(
      "pointerdown",
      (event) => {
        if (event.target !== active) close();
      },
      { signal },
    );
    window.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") close();
      },
      { signal },
    );
    motion.addEventListener("change", close, { signal });
    document.addEventListener("visibilitychange", close, { signal });
    mediaQuery.addEventListener("change", close, { signal });
    window.addEventListener("resize", close, { signal });
    window.addEventListener("scroll", close, { passive: true, signal });
    return () => {
      close();
      controller.abort();
    };
  }, []);
  return (
    <section id="about" className="hero" aria-labelledby="name">
      <article>
        <h1 id="name">
          Patrick <b style={{ fontWeight: "inherit" }}>Tumbucon.</b>
        </h1>
        <p className="intro text-balance">
          Systems-minded engineer with an eye for design. I enjoy thematic flair, delightful QoL
          moments, and knowing when to push an idea in a bold direction.
        </p>
        <button
          id="bio-toggle"
          type="button"
          aria-expanded={expanded}
          aria-controls="biography"
          onClick={() => setExpanded((open) => !open)}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"
            fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M8 2v11" />
            <path d="M8 13 3 8" />
            <path d="M8 13l5-5" />
          </svg>
          {expanded ? "Show less" : "More about me"}
        </button>
        <div id="biography" inert={!expanded}>
          <div className="bio-copy">
          <p>
            I was born in the Philippines and grew up in Los Angeles County. I studied computer
            engineering at UC Riverside and now live in Seattle.
          </p>
          <p>
            When I'm not exploring the latest tech, you can find me playing{" "}
            <span>
              <button
                className="bio-detail"
                data-art="fighting"
                aria-expanded="false"
                aria-controls="peek"
              >
                fighting games
              </button>
              ,
            </span>{" "}
            tending to my multiple freshwater{" "}
            <span>
              <button
                className="bio-detail"
                data-art="aquarium"
                aria-expanded="false"
                aria-controls="peek"
              >
                aquariums
              </button>
              ,
            </span>{" "}
            occasionally{" "}
            <span>
              <button
                className="bio-detail"
                data-art="travel"
                aria-expanded="false"
                aria-controls="peek"
              >
                traveling
              </button>
              ,
            </span>{" "}
            oftentimes{" "}
            <span>
              <button
                className="bio-detail"
                data-art="cooking"
                aria-expanded="false"
                aria-controls="peek"
              >
                cooking
              </button>
              ,
            </span>{" "}
            but mostly hanging out on a{" "}
            <button
              className="bio-detail"
              data-art="trail"
              aria-expanded="false"
              aria-controls="peek"
            >
              trail
            </button>{" "}
            <span>
              with my{" "}
              <button
                className="bio-detail"
                data-art="uber"
                aria-expanded="false"
                aria-controls="peek"
              >
                Uber
              </button>
              .
            </span>
          </p>
          </div>
        </div>
      </article>
      <button
        className="bio-photo"
        aria-pressed={color}
        onClick={() => setColor(!color)}
        aria-label="Show portrait in color"
      >
        <img
          src="/about/portrait.webp"
          width="768"
          height="768"
          alt="Patrick Tumbucon wearing sunglasses"
        />
        <img className="halftone" src="/about/ink.webp" width="768" height="768" alt="" />
        <Halo />
      </button>

      <figure id="peek">
        <img
          hidden
          id="aquarium"
          src="/about/aquarium.webp"
          alt="Fish swimming among broad green leaves and driftwood above golden sand"
        />
        <img
          hidden
          id="travel"
          src="/about/travel.webp"
          alt="Patrick in front of the Glico sign in Osaka"
        />
        <video
          hidden
          id="fighting"
          muted
          loop
          playsInline
          preload="none"
          poster="/about/fighting.webp"
          src="/about/fgcclip.webm"
          aria-label="A clip from a Guilty Gear Strive match"
        ></video>
        <img
          hidden
          id="cooking"
          src="/about/cooking.webp"
          alt="A plate of katsu curry and rice with a corgi in the background"
        />
        <img
          hidden
          id="trail"
          src="/about/trail.webp"
          alt="Patrick and Uber walking along a wooden boardwalk through a forested mountainside"
        />
        <img
          hidden
          id="uber"
          src="/about/uber.webp"
          alt="Uber, a smiling corgi perched on a rock among autumn leaves"
        />
      </figure>
    </section>
  );
}
