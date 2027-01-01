// Read once, before the first paint. Regular visits keep the standard About page.
(() => {
  const key = "aurora:sun-entry";
  let entry;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return;
    sessionStorage.removeItem(key);
    entry = JSON.parse(raw);
  } catch {
    return;
  }

  const age = Date.now() - entry?.time;
  const [navigation] = performance.getEntriesByType("navigation");
  if (entry?.path !== location.pathname || !Number.isFinite(age) || age < 0 || age > 10000 ||
      navigation?.type !== "navigate" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const root = document.documentElement;
  const finish = event => {
    if (event.animationName && event.animationName !== "sun-arrival") return;
    root.removeAttribute("data-sun-entry");
    root.removeEventListener("animationend", finish);
    root.removeEventListener("animationcancel", finish);
  };
  root.setAttribute("data-sun-entry", "");
  root.addEventListener("animationend", finish);
  root.addEventListener("animationcancel", finish);
  window.addEventListener("pagehide", finish, { once: true });
})();
