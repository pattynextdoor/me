export function setupControls(signal) {
  const clock = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    minute: "2-digit",
  });
  const now = document.querySelector("#now");
  const updateClock = () => {
    now.textContent = clock.format(new Date());
  };
  updateClock();
  const timer = setInterval(updateClock, 30000);
  signal.addEventListener("abort", () => clearInterval(timer), { once: true });

  const motion = document.querySelector("#motion");
  motion.addEventListener(
    "click",
    () => {
      const paused = motion.toggleAttribute("data-paused");
      motion.title = paused ? "Resume motion" : "Pause motion";
      motion.setAttribute("aria-label", motion.title);
      motion.dispatchEvent(new Event("change"));
    },
    { signal },
  );
}
