export default function Footer() {
  return (
    <>
      <footer>
        <div className="contact">
          <a href="https://github.com/pattynextdoor">
            GitHub
            <svg className="arrow" aria-hidden="true">
              <use href="#out" />
            </svg>
          </a>
          <a href="https://linkedin.com/in/patricktumbucon">
            LinkedIn
            <svg className="arrow" aria-hidden="true">
              <use href="#out" />
            </svg>
          </a>
          <a href="mailto:patricktumbucon@gmail.com">
            Email
            <svg className="arrow" aria-hidden="true">
              <use href="#out" />
            </svg>
          </a>
        </div>
        <span className="mono">Patrick Tumbucon · Seattle, WA</span>
      </footer>
    </>
  );
}
