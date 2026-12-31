import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { projects } from "@/lib/projects";
import Study from "./Study";
import "./study.css";

type Props = { params: Promise<{ model: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return projects.map(({ model }) => ({ model }));
}
async function findProject({ params }: Props) {
  const { model } = await params;
  return projects.find((project) => project.model === model) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const project = await findProject(props);
  return { title: project.title + " — " + project.caption };
}
export default async function Portrait(props: Props) {
  const project = await findProject(props);
  return (
    <section
      className="portrait"
      style={
        { background: project.background, "--shade": `${project.shade * 100}%` } as CSSProperties
      }
      aria-label={project.title}
    >
      <Study model={project.model} image={project.image} alt={project.alt} />
      <header>
        <span>{project.tag}</span>
        <span>{project.title}</span>
      </header>
      <footer>
        <span>{project.caption}</span>
        {project.model === "tp" && (
          <button type="button" id="card" disabled>
            {project.action}
          </button>
        )}
        <a href={"/portraits/" + project.model + ".glb"} download>
          GLB
        </a>
      </footer>
    </section>
  );
}
