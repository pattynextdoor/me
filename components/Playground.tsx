"use client";

import { useEffect, useRef } from "react";
import "./playground.css";

const toys = [
  {
    id: "microtome",
    name: "Microtome",
    description: "MD to HTML in Blood",
    action: "Show anatomical cross-section",
  },
  {
    id: "toph",
    name: "toph",
    description: "CLI Agent Dashboard in Go",
    action: "Switch activity views",
    href: "https://www.patricktumbucon.com/toph",
  },
  {
    id: "dossier",
    name: "Dossier",
    description: "Context synthesis Tauri app",
    action: "Open the case file",
    href: "https://dossier-landing.vercel.app/",
  },
  {
    id: "uberfetch",
    name: "uberfetch",
    description: "System info visuals",
    action: "Turn the hypercube inside out",
    href: "https://github.com/pattynextdoor/uberfetch",
  },
  {
    id: "vesper",
    name: "vesper",
    description: "Starship prompt",
    action: "Align the celestial rings",
    href: "https://github.com/pattynextdoor/vesper",
  },
];

export default function Playground() {
  const shelf = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = shelf.current!;
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      import("./portraits/playground").then(({ setupToys }) => {
        if (!controller.signal.aborted) setupToys(list, controller.signal);
      });
    }, { rootMargin: "240px" });
    observer.observe(list);
    const visibility = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-visible", entry.isIntersecting);
      }
    });
    list.querySelectorAll("button").forEach((button) => visibility.observe(button));
    return () => {
      visibility.disconnect();
      observer.disconnect();
      controller.abort();
    };
  }, []);

  return (
    <section id="playground" aria-labelledby="playground-title">
      <div className="sectionhead">
        <h2 id="playground-title">Playground</h2>
        <p>Toys I built to learn or just out of curiosity.</p>
      </div>
      <ul ref={shelf} className="toys">
        {toys.map(({ id, name, description, href, action }) => (
          <li key={id}>
            <button
              type="button"
              disabled
              data-toy={id}
              aria-label={`${name}: ${action}`}
              aria-pressed="false"
              title={action}
            >
              <span className="toy-art" aria-hidden="true">
                <img
                  src={`/toys/${id}.webp`}
                  alt=""
                  width={320}
                  height={320}
                  loading="lazy"
                />
              </span>
            </button>
            <h3>
              {href ? (
                <a href={href}>
                  {name}{" "}
                  <svg className="arrow" aria-hidden="true">
                    <use href="#out" />
                  </svg>
                </a>
              ) : name}
            </h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
