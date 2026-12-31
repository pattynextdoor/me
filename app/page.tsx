import Header from "@/components/Header";
import ExperienceSection from "@/components/ExperienceSection";
import ProjectsSection from "@/components/ProjectsSection";
import Playground from "@/components/Playground";
import About from "@/components/About";
import Footer from "@/components/Footer";
import { getAllPosts } from "@/lib/posts";
import "./portfolio.css";

const date = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const showBlog = false;

export default function Home() {
  const posts = showBlog ? getAllPosts() : [];
  return (
    <div id="top" className="portfolio">
      <svg className="defs" aria-hidden="true">
        <symbol id="out" viewBox="0 0 16 16">
          <path d="M3 13 13 3M3.5 3H13v9.5" />
        </symbol>
      </svg>

      <Header showBlog={posts.length > 0} />
      <About />
      <ExperienceSection />
      <ProjectsSection />
      <Playground />
      {posts.length > 0 && (
        <section className="lower writing">
          <div className="sectionhead">
            <h2>Writing</h2>
          </div>
          {posts.map(({ slug, frontmatter, readingTime }) => (
            <a className="row" key={slug} href={"/blog/" + slug}>
              <strong>{frontmatter.title}</strong>
              <span className="credit">
                <time dateTime={frontmatter.date}>{date.format(new Date(frontmatter.date))}</time> ·{" "}
                {Math.ceil(readingTime.minutes)} min read
              </span>
            </a>
          ))}
        </section>
      )}
      <Footer />
    </div>
  );
}
