"use client";
import { type CSSProperties, useEffect } from "react";
import { projects } from "@/lib/projects";
import { setupShowcase } from "./portraits/showcase";
import { setupGallery } from "./portraits/gallery";
import { setupSculpture } from "./portraits/sculpture";

export default function ProjectsSection() {
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setupSculpture(signal);
    setupShowcase(signal);
    setupGallery(signal);
    return () => controller.abort();
  }, []);
  return (
    <section id="projects" aria-labelledby="work-title">
      <div className="showcase">
        <div className="sectionhead">
          <h2 id="work-title">Projects</h2>
          <div className="views" role="group" aria-label="Project display">
            <button type="button" id="motion" aria-label="Pause motion" title="Pause motion">
              <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path className="pause" d="M3 2h3v12H3zm7 0h3v12h-3z" />
                <path className="play" d="M3 1l11 7-11 7z" />
              </svg>
            </button>
            <button type="button" aria-pressed="true" id="gallery">
              <svg viewBox="0 0 15 15" fill="currentColor" aria-hidden="true">
                <path d="M1 1h5.5v5.5H1zm7.5 0H14v5.5H8.5zM1 8.5h5.5V14H1zm7.5 0H14V14H8.5z" />
              </svg>
              Gallery
            </button>
            <button type="button" id="index" aria-pressed="false">
              <svg viewBox="0 0 15 15" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M0 2h2m2 0h11M0 7.5h2m2 0h11M0 13h2m2 0h11" />
              </svg>
              Index
            </button>
          </div>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-label="Projects scroll progress"
          aria-valuenow={0}
        >
          <span></span>
        </div>

        <div className="gallery" style={{ "--paper": projects[0].paper } as CSSProperties}>
          <svg className="defs" aria-hidden="true">
            <symbol id="expand" viewBox="0 0 16 16">
              <path
                d="M1.5 6V1.5H6m4 0h4.5V6m0 4v4.5H10m-4 0H1.5V10"
                fill="none"
                stroke="currentColor"
              />
            </symbol>
          </svg>

          {projects.map(({ model, title, description, image, href, paper }, i) => (
            <div className={i === 0 ? "project active" : "project"} key={model}>
              <button
                type="button"
                className="pick"
                style={{ "--paper": paper } as CSSProperties}
                aria-label={"Show " + title + " portrait"}
                aria-pressed={i === 0}
              >
                <img src={image} alt="" />
                {title}
              </button>
              <a className="feature" href={href}>
                <span className="title">
                  {title}{" "}
                  <svg className="arrow" aria-hidden="true">
                    <use href="#out" />
                  </svg>
                </span>
                <span className="desc">{description}</span>
              </a>
            </div>
          ))}
          {projects.map(({ model, title, image, alt, tag, action, shade }, i) => (
            <div className={i === 0 ? "study current" : "study"} key={model}>
              <button
                className="media"
                type="button"
                data-model={model}
                style={{ "--shade": shade } as CSSProperties}
                aria-labelledby={model + "-cue"}
              >
                <img src={image} alt={alt} />
                <span className="tag">{tag}</span>
                <span className="cue" id={model + "-cue"}>
                  {action}
                </span>
              </button>
              <a
                className="expand"
                href={"/portraits/" + model}
                aria-label={"Expand " + title + " portrait"}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <use href="#expand" />
                </svg>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
