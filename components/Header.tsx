export default function Header({ showBlog }: { showBlog: boolean }) {
  return (
    <header>
      <div className="home">
        <a className="logo" href="#top" aria-label="Patrick Tumbucon — home">
          <svg width="39" height="35" viewBox="0 0 39 35" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M1 11 19.5 1 38 11 28 16.5 20.8 12.6 24 11 19.5 8.6 14.7 11 26.5 17.4 17.4 22.3V24.5Q17.4 31 11.5 27.8L6.2 24.95V33.5L1 30.7Z
                   M6.2 17V21L10.8 23.5Q13 24.7 13 22.7T10.8 19.5Z
                   M20.2 24.1V30.4L26.25 27.1V34L32 30.9V24L38 20.8V14.5Z"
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
        <a href="#playground">Playground</a>
        {showBlog && <a href="/blog">Blog</a>}
        <a href="mailto:patricktumbucon@gmail.com">
          Email{" "}
          <svg className="arrow" aria-hidden="true">
            <use href="#out" />
          </svg>
        </a>
      </nav>
    </header>
  );
}
