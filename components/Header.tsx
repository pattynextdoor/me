export default function Header() {
  return (
    <>
      <header>
        <div className="home">
          <a className="logo" href="#top" aria-label="Patrick Tumbucon — home">
            <svg width="39" height="35" viewBox="0 0 39 35" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M1 11 19.5 1 38 11 28 16.5 20.8 12.6 24 11 19.5 8.6 14.7 11 26.5 17.4 14 24.2 8 21v8L1 25zm7 4.2v2.1l6 3.2 2-1.1zM38 14v8l-6.5 3.6v4L24 34v-4.4l-6 3.2v-7.9z"
              />
            </svg>
          </a>
          <div className="clock mono">
            Seattle, WA <time id="now"></time>
          </div>
        </div>
        <nav aria-label="Main">
          <a href="#experience">Experience</a>
          <a href="#projects">Projects</a>
          <a href="/blog">Blog</a>
          <a href="mailto:patricktumbucon@gmail.com">
            Email{" "}
            <svg className="arrow" aria-hidden="true">
              <use href="#out" />
            </svg>
          </a>
        </nav>
      </header>

      <section className="hero" aria-labelledby="name">
        <div>
          <h1 id="name">
            Patrick <b style={{ fontWeight: "inherit" }}>Tumbucon.</b>
          </h1>
          <p className="intro">
            Senior Software Engineer at <a href="https://guild.com">Guild</a>. I build things that
            are useful to me.
            <br /> I like giving them a little thematic flair.
          </p>
        </div>
        <button className="art" aria-label="Pause motion">
          <canvas aria-hidden="true"></canvas>
        </button>
      </section>
    </>
  );
}
