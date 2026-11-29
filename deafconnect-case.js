(() => {
  const charts = [...document.querySelectorAll(".deafconnect-case [data-dc-chart]")];
  if (!charts.length) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const runningFrames = new Map();
  const valuesFor = (chart) => [...chart.querySelectorAll("[data-chart-value]")];
  const showFinalValues = (chart) => {
    valuesFor(chart).forEach((value) => {
      const frame = runningFrames.get(value);
      if (frame) window.cancelAnimationFrame(frame);
      runningFrames.delete(value);
      value.textContent = `${Number(value.dataset.chartValue).toFixed(2)}%`;
    });
    chart.classList.add("dc-chart-visible");
  };

  // Progressive enhancement: no observer or reduced motion leaves the complete chart visible.
  if (!("IntersectionObserver" in window) || reducedMotion.matches) return;

  const animateValue = (value, delay) => {
    const target = Number(value.dataset.chartValue);
    const start = performance.now() + delay;
    const duration = 900;
    const tick = (now) => {
      if (reducedMotion.matches) {
        value.textContent = `${target.toFixed(2)}%`;
        runningFrames.delete(value);
        return;
      }
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - (1 - progress) ** 3;
      value.textContent = `${(target * eased).toFixed(2)}%`;
      if (progress < 1) runningFrames.set(value, window.requestAnimationFrame(tick));
      else runningFrames.delete(value);
    };
    runningFrames.set(value, window.requestAnimationFrame(tick));
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const chart = entry.target;
      chart.classList.add("dc-chart-visible");
      valuesFor(chart).forEach((value, index) => animateValue(value, index * 110));
      observer.unobserve(chart);
    });
  }, { threshold: 0.28, rootMargin: "0px 0px -5% 0px" });

  charts.forEach((chart) => {
    chart.querySelectorAll(".dc-story-bars li").forEach((row, index) => {
      row.style.setProperty("--bar-delay", `${index * 110}ms`);
    });
    chart.classList.add("dc-chart-ready");
    observer.observe(chart);
  });

  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) return;
    observer.disconnect();
    charts.forEach(showFinalValues);
  });
})();
