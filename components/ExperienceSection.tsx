export default function ExperienceSection() {
  return (
    <>
      <section id="experience" aria-labelledby="experience-title">
        <h2 id="experience-title">Experience</h2>
        <a href="https://guild.com/">
          <img src="/logos/guild.png" alt="" width="20" height="20" />
          <span className="job">
            <strong>Guild</strong> Senior Software Engineer
          </span>
          <span className="credit">2026 – Present</span>
          <p>I lead cross-team work on how Guild manages program pricing and academic calendars.</p>
        </a>
        <a href="https://azure.microsoft.com/">
          <img src="/logos/azure.svg" alt="" width="20" height="20" />
          <span className="job">
            <strong>Microsoft Azure</strong> Software Engineer II
          </span>
          <span className="credit">2021 – 2025</span>
          <p>I led the implementation of access controls for AI agents in Microsoft Entra ID</p>
        </a>
        <a href="https://amazon.com/">
          <img src="/logos/amazon.svg" alt="" width="20" height="20" />
          <span className="job">
            <strong>Amazon</strong> SDE I
          </span>
          <span className="credit">2019 – 2021</span>
          <p>
            I built seller identity checks and risk detection tools to help prevent money
            laundering.
          </p>
        </a>
        <a href="https://esri.com/">
          <img src="/logos/esri.svg" alt="" width="20" height="20" />
          <span className="job">
            <strong>Esri</strong> Technical SEO Intern
          </span>
          <span className="credit">2018</span>
          <p>
            I learned the ropes of office life and led a hackathon team building a neighborhood
            finder.
          </p>
        </a>
      </section>
    </>
  );
}
