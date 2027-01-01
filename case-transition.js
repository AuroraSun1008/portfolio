// Keep the real links and history entries. The last frame of the tour and
// the first frame of a case use the same project colour, even without View Transitions.
(() => {
  const root = document.documentElement;
  const project = root.dataset.theme;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canMove = () => !reduced.matches && !!root.animate;
  const key = "aurora:work-transition";
  const returning = performance.getEntriesByType("navigation")[0]?.type === "back_forward";
  let animation, timer, navigation;

  // Only the deliberate Work -> case link carries live artwork across documents.
  // Other navigations (including a browser return) retain their existing cameras.
  const canCarry = () => canMove() && "onpageswap" in window && "onpagereveal" in window
    && CSS.supports("view-transition-name", "portfolio-art");
  for (const event of ["pageswap", "pagereveal"]) {
    window.addEventListener(event, e => {
      if (!e.viewTransition || root.hasAttribute("data-carry")) return;
      // A quick Back can reach the page before the shared artwork is ready.
      // Skipping that transition deliberately rejects its ready promise.
      e.viewTransition.ready.catch(error => {
        if (error.name !== "AbortError") throw error;
      });
      e.viewTransition.skipTransition();
    });
  }

  // A single use hand-off prevents direct visits, reloads and other links
  // from playing the entrance or changing the Work destination.
  function send(link, action, flat = history.state?.workFlat) {
    try {
      sessionStorage.setItem(key, JSON.stringify({ path: link.pathname, time: Date.now(), action, flat,
        sky: action === "planet" ? history.state?.orbit : action === "language" ? history.state?.sky : undefined,
        carry: action === "enter" && flat && canCarry() }));
      return true;
    } catch { return false; }
  }
  function receive() {
    try {
      const ticket = JSON.parse(sessionStorage.getItem(key));
      sessionStorage.removeItem(key);
      if (ticket?.path === location.pathname && Date.now() - ticket.time < 15000) return ticket;
    } catch { /* Storage disabled: keep native navigation. */ }
  }
  const { action, flat, carry, sky } = receive() || {};

  function clear() {
    clearTimeout(timer);
    clearTimeout(navigation);
    animation?.cancel();
    document.querySelector(".chapter.turning")?.classList.remove("turning");
    delete root.dataset.caseTurn;
    delete root.dataset.carry;
    root.style.removeProperty("--turn-height");
  }
  function scene(phase) {
    root.dataset.caseTurn = phase;
    clearTimeout(timer);
    timer = setTimeout(clear, 5000);
  }
  function plainLink(event) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    return event.target.closest("a[href]:not([target]):not([download])");
  }

  if (project) {
    if (action === "enter" || action === "planet" || action === "language") {
      history.replaceState({ ...history.state, workSource: action, workFlat: flat, sky }, "");
    }
    if (project === "plantpal" && action === "planet" && canMove()) {
      root.dataset.passage = "land";
      setTimeout(() => { if(root.dataset.passage==="land") delete root.dataset.passage; }, 3200);
    } else if ((action === "enter" || action === "planet") && canMove()) {
      if (carry && canCarry()) root.dataset.carry = "in";
      scene("hold");
      document.addEventListener("DOMContentLoaded", () => {
        const vista = document.querySelector("#overview > .vista");
        if (vista) root.style.setProperty("--turn-height", vista.offsetHeight + "px");
        root.dataset.caseTurn = "arrive";
        clearTimeout(timer);
        timer = setTimeout(clear, 600);
      });
    }
    if (!history.state?.workSource) return;

    document.addEventListener("DOMContentLoaded", () => {
      const work = document.querySelector('.home-links a[href$="#projects"]');
      if (!work) return;
      work.hash = "project-" + project;
      if (history.state.workFlat) {
        const params = new URLSearchParams(work.search);
        params.set("view", "flat");
        work.search = params;
      }
    });
    window.addEventListener("click", event => {
      const link = plainLink(event);
      if (!link) return;
      if (root.dataset.caseTurn === "depart") clear();
      if (link.matches(".portfolio-language a:not([aria-current])")) {
        send(link, "language");
        return;
      }
      if (!link.matches(".home-links a, .back-link, [data-back-to-work]") || link.hash !== "#project-" + project) return;
      // After a language change, follow the localised URL, not the previous language.
      const back = history.state?.workSource === "enter" && history.length > 1 && !location.hash;
      if (!back && !send(link, "return")) return;
      event.preventDefault();
      const go = () => back ? history.back() : location.assign(link.href);
      if (!canMove()) return go();
      scene("depart");
      navigation = setTimeout(go, 210);
    });
    window.addEventListener("pagehide", clear);
    return;
  }

  // The home map links directly to each case.
  window.enterFromPlanet = (link, flat) => {
    send(link, "planet", flat);
    location.assign(link.href);
  };

})();
