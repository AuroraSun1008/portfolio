if ("scrollRestoration" in history) {
  history.scrollRestoration = document.body.classList.contains("home-page") ? "auto" : "manual";
}

document.body.classList.add("is-loaded");

const autoplayVideos = [...document.querySelectorAll("video[autoplay], video[data-autoplay]")];

if (autoplayVideos.length) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const shown = new Set(), stopped = new WeakSet(), blocked = new Set();
  function sync(video) {
    if (!shown.has(video) || document.hidden || reduced.matches) {
      blocked.delete(video);
      if (!video.paused) video.pause();
    } else if (video.paused && !stopped.has(video)) {
      video.play().catch(err => { if (err.name === "NotAllowedError") blocked.add(video); });
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) shown.add(entry.target);
      else shown.delete(entry.target);
      sync(entry.target);
    }
  });
  for (const video of autoplayVideos) {
    video.autoplay = false;
    video.defaultMuted = video.muted = video.loop = video.playsInline = true;
    video.addEventListener("play", () => { stopped.delete(video); blocked.delete(video); });
    video.addEventListener("pause", () => {
      if (shown.has(video) && !document.hidden && !reduced.matches && video.paused) stopped.add(video);
    });
    observer.observe(video);
  }
  document.addEventListener("visibilitychange", () => autoplayVideos.forEach(sync));
  reduced.addEventListener("change", () => autoplayVideos.forEach(sync));
  document.addEventListener("pointerdown", e => {
    for (const video of blocked) if (!video.contains(e.target)) sync(video);
  }, {passive:true});
}

const homeIntro = document.querySelector("[data-home-intro]");
const historyVisit = performance.getEntriesByType("navigation")[0]?.type === "back_forward";

if (homeIntro) {
  const params = new URLSearchParams(location.search);
  const skip = params.get("intro") === "done" || location.hash ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches || historyVisit;
  const closeIntro = () => homeIntro.classList.remove("is-playing");

  if (params.get("intro") === "done" && location.protocol !== "file:") {
    params.delete("intro");
    history.replaceState(history.state, "", location.pathname + (params.size ? "?" + params : "") + location.hash);
  }
  if (!skip) {
    homeIntro.classList.add("is-playing");
    window.setTimeout(closeIntro, 1050);
    for (const event of ["pointerdown", "pointermove", "keydown", "scroll"]) {
      window.addEventListener(event, closeIntro, { once: true, passive: true });
    }
  }
}

const filters = document.querySelectorAll(".filter");
const cards = document.querySelectorAll(".project-card");
const homeBlooms = document.querySelector(".home-blooms");
const landscape = document.querySelector(".landscape");
const cursorHint = document.querySelector(".cursor-hint");
const cursorTargets = document.querySelectorAll("[data-cursor]");
const canUseCustomCursor = window.matchMedia("(pointer: fine)").matches;

filters.forEach((filter) => {
  filter.addEventListener("click", () => {
    const value = filter.dataset.filter;

    filters.forEach((item) => item.classList.toggle("active", item === filter));
    cards.forEach((card) => {
      const tags = card.dataset.tags?.split(" ") ?? [];
      card.classList.toggle("is-hidden", !tags.includes(value));
    });
  });
});

if (homeBlooms) {
  const header = document.querySelector(".site-header");
  const updateHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 30);
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  // On keyboard return, restore the exact link (the header and hero share URLs).
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="./"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const homeLink = event.detail === 0 ? Array.from(document.links).indexOf(link) : null;
    const homeScroll = link.matches(".case-link") ? { y: scrollY } : null;
    history.replaceState({ ...history.state, homeLink, homeScroll }, "");
  });
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted && !historyVisit) return;
    const { homeScroll, homeLink } = history.state ?? {};
    const link = document.links[homeLink];
    requestAnimationFrame(() => {
      if (homeScroll) window.scrollTo({ top: homeScroll.y, behavior: "instant" });
      if (!link) return;
      link.focus({ preventScroll: true });
      // The camera also depends on scrollY. Its bounds settle after the next frame.
      if (homeScroll && link.matches(".case-link")) return;
      if (link.getBoundingClientRect().top < header.offsetHeight || link.getBoundingClientRect().bottom > innerHeight) {
        link.scrollIntoView({ block: "center", behavior: "instant" });
      }
    });
  });

  // The artwork stays registered to the viewport, even over the fixed header.
  let frame = 0;
  let x = 0, y = 0;
  const paintFlowerMask = () => {
    frame = 0;
    homeBlooms.style.setProperty("--flower-x", x + "px");
    homeBlooms.style.setProperty("--flower-y", y + "px");
    homeBlooms.classList.add("flower-hover");
  };
  const hideFlowers = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    homeBlooms.classList.remove("flower-hover");
  };
  const followPointer = (event) => {
    if (event.pointerType === "touch") return hideFlowers();
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(paintFlowerMask);
  };
  window.addEventListener("pointermove", followPointer, { passive: true });
  document.addEventListener("pointerenter", followPointer);
  document.addEventListener("pointerleave", hideFlowers);
  document.addEventListener("pointercancel", hideFlowers);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      hideFlowers();
      document.body.classList.remove("cursor-ready");
    }
  });
  window.addEventListener("blur", hideFlowers);
  window.addEventListener("pagehide", hideFlowers);
}

if (canUseCustomCursor) {
  const sunCursor = document.createElement("div");
  sunCursor.className = "sun-cursor";
  sunCursor.setAttribute("aria-hidden", "true");
  document.body.appendChild(sunCursor);

  const moveCursor = (event) => {
    document.body.classList.add("cursor-ready");
    sunCursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;

    if (cursorHint) {
      cursorHint.style.left = `${event.clientX}px`;
      cursorHint.style.top = `${event.clientY + 30}px`;
    }
  };

  window.addEventListener("pointermove", moveCursor, { passive: true });

  document.addEventListener("pointerleave", () => {
    document.body.classList.remove("cursor-ready");
  });

  cursorTargets.forEach((target) => {
    target.addEventListener("pointerenter", (event) => {
      if (cursorHint) {
        cursorHint.textContent = target.dataset.cursor || "open";
        cursorHint.classList.add("visible");
      }
      document.body.classList.add("cursor-active");
      moveCursor(event);
    });

    target.addEventListener("pointermove", moveCursor);

    target.addEventListener("pointerleave", () => {
      if (cursorHint) {
        cursorHint.classList.remove("visible");
      }
      document.body.classList.remove("cursor-active");
    });
  });

  document.addEventListener("pointerdown", (event) => {
    const burst = document.createElement("span");
    burst.className = "sun-burst";
    burst.setAttribute("aria-hidden", "true");
    burst.style.left = `${event.clientX}px`;
    burst.style.top = `${event.clientY}px`;

    for (let index = 0; index < 8; index += 1) {
      const ray = document.createElement("span");
      ray.style.setProperty("--angle", `${index * 45}deg`);
      burst.appendChild(ray);
    }

    document.body.appendChild(burst);
    window.setTimeout(() => burst.remove(), 820);
  });
}

const caseRailLinks = document.querySelectorAll(".case-rail a[data-label]");
caseRailLinks.forEach((link) => {
  const showRailState = () => {
    link.classList.add("is-rail-hover");
    document.body.classList.add("case-rail-hover");
  };
  const hideRailState = () => {
    link.classList.remove("is-rail-hover");
    document.body.classList.remove("case-rail-hover");
  };

  link.addEventListener("pointerenter", showRailState);
  link.addEventListener("focus", showRailState);
  link.addEventListener("pointerleave", hideRailState);
  link.addEventListener("blur", hideRailState);
});

const nightMatchCards = document.querySelectorAll("[data-match-card]");

let nightMatchAutoTimer;
let nightMatchUserStarted = false;

const popNightMatchCard = (card) => {
  card.classList.add("is-popping");
  window.setTimeout(() => {
    card.classList.remove("is-popping");
    card.classList.add("is-popped");
  }, 640);
};

const setNightMatchCardState = (card, isMatched, shouldPop = true) => {
  card.classList.toggle("is-matched", isMatched);
  card.setAttribute("aria-pressed", String(isMatched));
  card.dataset.cursor = isMatched ? "show quote" : "reveal design";
  if (isMatched && shouldPop) popNightMatchCard(card);
};

nightMatchCards.forEach((card) => {
  card.addEventListener("click", () => {
    nightMatchUserStarted = true;
    window.clearTimeout(nightMatchAutoTimer);
    setNightMatchCardState(card, !card.classList.contains("is-matched"), false);

    if ([...nightMatchCards].every((item) => item.classList.contains("is-matched"))) {
      nightMatchCards.forEach((item, index) => {
        window.setTimeout(() => popNightMatchCard(item), index * 120);
      });
    }
  });
});

const nightMatchSection = document.querySelector(".night-design-response");

if (nightMatchCards.length && nightMatchSection) {
  const nightMatchObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        nightMatchAutoTimer = window.setTimeout(() => {
          if (nightMatchUserStarted) return;
          nightMatchCards.forEach((card, index) => {
            window.setTimeout(() => setNightMatchCardState(card, true), index * 260);
          });
        }, 2000);
        nightMatchObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.42 },
  );

  nightMatchObserver.observe(nightMatchSection);
}

const revealItems = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.16 },
);

revealItems.forEach((item) => revealObserver.observe(item));

let ticking = false;
window.addEventListener(
  "scroll",
  () => {
    if (!landscape || ticking) return;
    window.requestAnimationFrame(() => {
      landscape.style.transform = `translateY(${Math.min(window.scrollY * 0.035, 28)}px)`;
      ticking = false;
    });
    ticking = true;
  },
  { passive: true },
);

const caseLinks = document.querySelectorAll("[data-case-link]");
const caseSections = document.querySelectorAll("[data-case-section]");

if (caseLinks.length && caseSections.length) {
  const setActiveCaseSection = (sectionName) => {
    caseLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.caseLink === sectionName);
    });
  };

  const caseObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveCaseSection(entry.target.dataset.caseSection);
        }
      });
    },
    { rootMargin: "-34% 0px -52% 0px", threshold: 0.14 },
  );

  caseSections.forEach((section) => caseObserver.observe(section));

  caseLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveCaseSection(link.dataset.caseLink);
    });
  });

  let caseScrollTicking = false;
  const updateActiveCaseFromScroll = () => {
    const marker = window.innerHeight * 0.42;
    let currentSection = null;

    caseSections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= marker && rect.bottom >= marker) {
        currentSection = section;
      }
    });

    if (!currentSection) {
      currentSection = [...caseSections].reduce((closest, section) => {
        const rect = section.getBoundingClientRect();
        const distance = Math.abs(rect.top - marker);
        return distance < closest.distance ? { section, distance } : closest;
      }, { section: caseSections[0], distance: Number.POSITIVE_INFINITY }).section;
    }

    if (currentSection) setActiveCaseSection(currentSection.dataset.caseSection);
  };

  window.addEventListener(
    "scroll",
    () => {
      if (caseScrollTicking) return;
      window.requestAnimationFrame(() => {
        updateActiveCaseFromScroll();
        caseScrollTicking = false;
      });
      caseScrollTicking = true;
    },
    { passive: true },
  );

  updateActiveCaseFromScroll();
}

const chatStages = document.querySelectorAll("[data-chat-stage]");

chatStages.forEach((stage) => {
  const tabs = [...stage.querySelectorAll("[data-chat-tab]")];
  const threads = [...stage.querySelectorAll("[data-chat-thread]")];
  const questionNumber = stage.querySelector("[data-chat-question-number]");
  const questionText = stage.querySelector("[data-chat-question-text]");
  if (!tabs.length || !threads.length) return;

  let activeChatIndex = Math.max(0, threads.findIndex((thread) => thread.classList.contains("active")));
  let chatTimer;
  const chatRotationMs = 8200;

  const replayThreadMotion = (thread) => {
    thread.querySelectorAll(".chat-bubble, .chat-insight").forEach((node) => {
      node.style.setProperty("animation", "none", "important");
      void node.offsetWidth;
      node.style.removeProperty("animation");
    });
  };

  const setChatThread = (nextIndex) => {
    activeChatIndex = (nextIndex + threads.length) % threads.length;
    const activeTab = tabs[activeChatIndex];

    tabs.forEach((tab, index) => {
      tab.classList.toggle("active", index === activeChatIndex);
      tab.setAttribute("aria-pressed", String(index === activeChatIndex));
    });

    if (questionNumber) questionNumber.textContent = activeTab?.textContent?.trim() || `Q${activeChatIndex + 1}`;
    if (questionText) questionText.textContent = activeTab?.dataset.question || "";

    threads.forEach((thread, index) => {
      const isActive = index === activeChatIndex;
      thread.classList.toggle("active", isActive);
      if (isActive) replayThreadMotion(thread);
    });
  };

  const startChatRotation = () => {
    window.clearInterval(chatTimer);
    chatTimer = window.setInterval(() => {
      setChatThread(activeChatIndex + 1);
    }, chatRotationMs);
  };

  tabs.forEach((tab, index) => {
    tab.setAttribute("aria-pressed", String(index === activeChatIndex));
    tab.addEventListener("click", () => {
      setChatThread(index);
      startChatRotation();
    });
  });

  setChatThread(activeChatIndex);
  startChatRotation();
});

const painPointImages = document.querySelectorAll(".pain-point-image-wrap");

painPointImages.forEach((wrap) => {
  wrap.addEventListener("pointerenter", () => wrap.classList.add("tilted"));
  wrap.addEventListener("pointerleave", () => wrap.classList.remove("tilted"));
});

if (painPointImages.length) {
  document.addEventListener("mousemove", (event) => {
    painPointImages.forEach((wrap) => {
      const rect = wrap.getBoundingClientRect();
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      wrap.classList.toggle("tilted", inside);
    });
  });
}

const pelotonCharts = document.querySelectorAll("[data-peloton-chart]");

pelotonCharts.forEach((chart) => {
  const options = [...chart.querySelectorAll("[data-peloton-chart-option]")];
  const valueNode = chart.querySelector("[data-chart-value]");
  const labelNode = chart.querySelector("[data-chart-label]");
  const titleNode = chart.querySelector("[data-chart-title]");
  const descriptionNode = chart.querySelector("[data-chart-description]");
  if (!options.length || !valueNode || !labelNode || !titleNode || !descriptionNode) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let frameId = 0;
  let currentFill = 0;
  let currentValue = 0;
  let hasPlayedIntro = false;

  const parseNumber = (value) => {
    const match = String(value || "").match(/-?\d+(\.\d+)?/);
    return match ? Number(match[0]) : 0;
  };

  const formatValue = (template, value) => {
    const rounded = Number.isInteger(parseNumber(template)) ? Math.round(value) : Math.round(value * 10) / 10;
    return String(template || "").includes("%") ? `${rounded}%` : String(rounded);
  };

  const setChartVisual = (fill, value, template) => {
    currentFill = fill;
    currentValue = value;
    chart.style.setProperty("--chart-fill", `${fill}%`);
    chart.style.setProperty("--chart-angle", `${fill * 3.6}deg`);
    valueNode.textContent = formatValue(template, value);
  };

  const animateChartVisual = (option, fromZero = false) => {
    window.cancelAnimationFrame(frameId);

    const targetFill = parseNumber(option.dataset.fill || "70");
    const targetValue = parseNumber(option.dataset.value || "0");
    const valueTemplate = option.dataset.value || "";
    const startFill = fromZero ? 0 : currentFill;
    const startValue = fromZero ? 0 : currentValue;
    const duration = fromZero ? 1100 : 760;
    const startTime = performance.now();

    if (reducedMotion) {
      setChartVisual(targetFill, targetValue, valueTemplate);
      return;
    }

    chart.classList.add("is-changing", "is-counting", "is-animating");

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextFill = startFill + (targetFill - startFill) * eased;
      const nextValue = startValue + (targetValue - startValue) * eased;

      setChartVisual(nextFill, nextValue, valueTemplate);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
        return;
      }

      setChartVisual(targetFill, targetValue, valueTemplate);
      window.setTimeout(() => {
        chart.classList.remove("is-changing", "is-counting", "is-animating");
      }, 180);
    };

    frameId = window.requestAnimationFrame(tick);
  };

  const setChartOption = (option, animate = true, fromZero = false) => {
    options.forEach((item) => {
      const isActive = item === option;
      item.classList.toggle("active", isActive);
      item.setAttribute("aria-pressed", String(isActive));
    });

    chart.style.setProperty("--chart-index", option.dataset.index || "0");
    labelNode.textContent = option.dataset.label || "";
    titleNode.textContent = option.dataset.title || "";
    descriptionNode.textContent = option.dataset.description || "";

    if (animate) {
      animateChartVisual(option, fromZero);
      return;
    }

    setChartVisual(parseNumber(option.dataset.fill || "70"), parseNumber(option.dataset.value || "0"), option.dataset.value || "");
  };

  options.forEach((option) => {
    option.setAttribute("aria-pressed", String(option.classList.contains("active")));
    option.addEventListener("click", () => setChartOption(option, true, false));
  });

  const initialOption = options.find((option) => option.classList.contains("active")) || options[0];
  setChartOption(initialOption, false);
  setChartVisual(0, 0, initialOption.dataset.value || "");

  const chartObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || hasPlayedIntro) return;
        hasPlayedIntro = true;
        chart.classList.add("is-visible");
        setChartOption(initialOption, true, true);
        chartObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.35 },
  );

  chartObserver.observe(chart);
});

const nightModalTriggers = document.querySelectorAll("[data-night-modal]");

if (nightModalTriggers.length) {
  const nightModal = document.createElement("div");
  nightModal.className = "night-screen-modal";
  nightModal.setAttribute("role", "dialog");
  nightModal.setAttribute("aria-modal", "true");
  nightModal.setAttribute("aria-label", "NightShift screen preview");
  nightModal.innerHTML = '<button type="button" aria-label="Close preview" data-cursor="close"></button><div class="night-modal-phone"><div class="night-modal-screen"><img alt="" /></div></div>';
  document.body.appendChild(nightModal);

  const modalImage = nightModal.querySelector("img");
  const closeButton = nightModal.querySelector("button");

  const closeNightModal = () => {
    nightModal.classList.remove("is-open");
    document.body.classList.remove("night-modal-open");
  };

  nightModalTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const source = trigger.dataset.nightModal;
      if (!source || !modalImage) return;
      const sourceImage = trigger.querySelector("img");
      modalImage.src = source;
      modalImage.alt = sourceImage?.alt || "NightShift screen preview";
      nightModal.classList.add("is-open");
      document.body.classList.add("night-modal-open");
    });
  });

  nightModal.addEventListener("click", (event) => {
    if (event.target === nightModal || event.target === closeButton) closeNightModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nightModal.classList.contains("is-open")) closeNightModal();
  });
}

const featureSwitchers = document.querySelectorAll("[data-feature-switcher]");

featureSwitchers.forEach((switcher) => {
  const panels = [...switcher.querySelectorAll("[data-feature-panel]")];
  const media = [...switcher.querySelectorAll("[data-feature-media]")];
  const dots = [...switcher.querySelectorAll(".feature-switch-dots span")];
  if (!panels.length || panels.length !== media.length) return;

  let activeFeatureIndex = -1;

  const playActiveMedia = (index) => {
    media.forEach((item, itemIndex) => {
      const video = item.querySelector("video");
      if (!video) return;
      if (itemIndex === index) {
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  };

  const setFeatureIndex = (index) => {
    const nextIndex = Math.max(0, Math.min(panels.length - 1, index));
    if (nextIndex === activeFeatureIndex) return;
    activeFeatureIndex = nextIndex;

    panels.forEach((panel, panelIndex) => {
      panel.classList.toggle("active", panelIndex === nextIndex);
    });
    media.forEach((item, itemIndex) => {
      item.classList.toggle("active", itemIndex === nextIndex);
    });
    dots.forEach((dot, dotIndex) => {
      dot.classList.toggle("active", dotIndex === nextIndex);
    });
    playActiveMedia(nextIndex);
  };

  const updateFeatureSwitch = () => {
    const rect = switcher.getBoundingClientRect();
    const stage = switcher.querySelector(".feature-switcher-stage");
    const stageHeight = stage?.offsetHeight || window.innerHeight;
    const releasePoint = rect.height - stageHeight;
    const isFixed = rect.top <= 86 && rect.bottom >= stageHeight + 86;
    const isEnded = rect.bottom < stageHeight + 86;

    switcher.classList.toggle("is-fixed", isFixed);
    switcher.classList.toggle("is-ended", isEnded);

    if (isFixed && stage) {
      const switcherRect = switcher.getBoundingClientRect();
      switcher.style.setProperty("--feature-stage-left", `${switcherRect.left}px`);
      switcher.style.setProperty("--feature-stage-width", `${switcherRect.width}px`);
    }

    const progress = Math.min(1, Math.max(0, (-rect.top + 86) / Math.max(1, releasePoint)));
    setFeatureIndex(Math.round(progress * (panels.length - 1)));
  };

  let featureTicking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (featureTicking) return;
      window.requestAnimationFrame(() => {
        updateFeatureSwitch();
        featureTicking = false;
      });
      featureTicking = true;
    },
    { passive: true },
  );

  setFeatureIndex(0);
  updateFeatureSwitch();
});

const personaButtons = document.querySelectorAll("[data-persona-button]");
const personaCards = document.querySelectorAll("[data-persona-card]");
const personaJourneys = document.querySelectorAll("[data-persona-journey]");

if (personaButtons.length && personaCards.length && personaJourneys.length) {
  const setPersona = (persona) => {
    personaButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.personaButton === persona);
    });
    personaCards.forEach((card) => {
      card.classList.toggle("active", card.dataset.personaCard === persona);
    });
    personaJourneys.forEach((journey) => {
      journey.classList.toggle("active", journey.dataset.personaJourney === persona);
    });
  };

  personaButtons.forEach((button) => {
    button.addEventListener("click", () => setPersona(button.dataset.personaButton));
  });
}

const lifeStack = document.querySelector("[data-life-stack]");

if (lifeStack) {
  const cards = Array.from(lifeStack.querySelectorAll("[data-life-card]"));
  const count = cards.length;
  const number = i => String(i).padStart(2,"0");
  const position = document.createElement("span");
  const total = document.createElement("span");
  const track = document.createElement("div");
  track.className = "photo-track";
  position.setAttribute("aria-live","polite");
  total.textContent = number(count);
  const stops = cards.map((card,index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", number(index + 1) + " · " + card.querySelector("figcaption").textContent);
    button.addEventListener("click", () => show(index));
    return button;
  });
  track.append(position, ...stops, total);
  lifeStack.append(track);

  let active = 0, drag, swiped = false;
  function peek(dx) {
    lifeStack.dispatchEvent(new CustomEvent("photopeek", { detail: dx }));
  }
  function show(index) {
    const direction = Math.sign(index - active);
    active = (index + count) % count;
    position.textContent = number(active+1);
    cards.forEach((card,i) => {
      card.classList.toggle("active", i === active);
      card.setAttribute("aria-hidden", String(i !== active));
      if (i === active) stops[i].setAttribute("aria-current","true");
      else stops[i].removeAttribute("aria-current");
    });
    lifeStack.dispatchEvent(new CustomEvent("photochange", { detail: { index: active, direction } }));
  }
  lifeStack.querySelector("[data-life-prev]").addEventListener("click", () => show(active-1));
  lifeStack.querySelector("[data-life-next]").addEventListener("click", () => show(active+1));
  lifeStack.addEventListener("pointerdown", event => {
    swiped = false;
    if (!event.isPrimary || event.button || event.target.closest("button,.photo-track")) return;
    drag = event.clientX;
    lifeStack.setPointerCapture(event.pointerId);
  });
  lifeStack.addEventListener("pointermove", event => {
    if (drag != null && event.isPrimary) peek(drag - event.clientX);
  });
  lifeStack.addEventListener("pointerup", event => {
    if (drag == null) return;
    const dx = event.clientX - drag;
    drag = null;
    swiped = Math.abs(dx) > 6;
    if (Math.abs(dx) > 32) show(active - Math.sign(dx));
    else peek(0);
  });
  lifeStack.addEventListener("pointercancel", () => { drag = null; peek(0); });
  lifeStack.addEventListener("click", event => {
    if (!swiped && !event.target.closest("button,.photo-track")) show(active+1);
  });
  document.addEventListener("keydown", event => {
    if (event.metaKey || event.altKey || event.ctrlKey || event.defaultPrevented) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.target.closest("a,input,textarea,[contenteditable]")) return;
    event.preventDefault();
    show(active + (event.key === "ArrowLeft" ? -1 : 1));
    if (track.contains(event.target)) stops[active].focus({preventScroll:true});
  });

  // One move per trackpad gesture. Long pages keep their native vertical scroll.
  let lastWheel = -Infinity, distance = 0, moved = false;
  document.addEventListener("wheel", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const vertical = Math.abs(event.deltaY) > Math.abs(event.deltaX);
    if (vertical && document.documentElement.scrollHeight > innerHeight + 2 &&
        (!lifeStack.contains(event.target) || matchMedia("(max-width:880px)").matches)) return;
    if (!vertical && !lifeStack.contains(event.target)) return;
    if (event.cancelable) event.preventDefault();
    const delta = (vertical ? event.deltaY : event.deltaX) * (event.deltaMode ? 30 : 1);
    if (event.timeStamp - lastWheel > 165) {
      distance = 0;
      moved = false;
    }
    lastWheel = event.timeStamp;
    distance += delta;
    if (!moved && Math.abs(distance) >= 30) {
      moved = true;
      show(active + Math.sign(distance));
    }
  }, {passive:false});
  show(0);
}

const scramblePhrase = document.querySelector(".scramble-phrase");

if (scramblePhrase) {
  const words = [...scramblePhrase.querySelectorAll("span")];
  let scrambleTimer;

  const scramble = () => {
    words.forEach((word) => {
      word.style.setProperty("--scramble-x", `${Math.round((Math.random() - 0.5) * 18)}px`);
      word.style.setProperty("--scramble-y", `${Math.round((Math.random() - 0.5) * 10)}px`);
      word.style.setProperty("--scramble-r", `${Math.round((Math.random() - 0.5) * 9)}deg`);
      word.style.setProperty("--scramble-s", `${1 + Math.random() * 0.05}`);
    });

    scramblePhrase.classList.add("is-scrambling");
    window.clearTimeout(scrambleTimer);
    scrambleTimer = window.setTimeout(() => {
      scramblePhrase.classList.remove("is-scrambling");
      words.forEach((word) => {
        word.style.removeProperty("--scramble-x");
        word.style.removeProperty("--scramble-y");
        word.style.removeProperty("--scramble-r");
        word.style.removeProperty("--scramble-s");
      });
    }, 260);
  };

  scramblePhrase.addEventListener("pointerenter", scramble);
  scramblePhrase.addEventListener("pointermove", (event) => {
    if (event.movementX || event.movementY) scramble();
  });
}

const impactMetricGroups = document.querySelectorAll("[data-impact-metrics]");

if (impactMetricGroups.length) {
  const animateNumber = (node) => {
    const target = Number(node.dataset.target || 0);
    const decimals = Number(node.dataset.decimals || 0);
    const suffix = node.dataset.suffix || "";
    const duration = 1450;
    const start = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      node.textContent = `${value.toFixed(decimals)}${suffix}`;

      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        node.textContent = `${target.toFixed(decimals)}${suffix}`;
      }
    };

    window.requestAnimationFrame(tick);
  };

  const metricObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || entry.target.dataset.animated === "true") return;
        entry.target.dataset.animated = "true";
        entry.target.classList.add("is-visible");
        entry.target.querySelectorAll("[data-count-up]").forEach(animateNumber);
      });
    },
    { threshold: 0.42 },
  );

  impactMetricGroups.forEach((group) => metricObserver.observe(group));
}

const confidenceCards = document.querySelectorAll("[data-confidence-card]");

if (confidenceCards.length) {
  const easeOutCubic = (progress) => 1 - Math.pow(1 - progress, 3);

  const animateConfidenceCard = (card) => {
    const total = card.querySelector("[data-confidence-total]");
    const bars = [...card.querySelectorAll("[data-bar-target]")];
    const targetTotal = Number(total?.dataset.confidenceTotal || 70);
    const duration = 1350;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = easeOutCubic(progress);

      if (total) total.textContent = `≈${Math.round(targetTotal * eased)}%`;
      bars.forEach((bar) => {
        const target = Number(bar.dataset.barTarget || 0);
        bar.style.setProperty("--bar-width", `${target * eased}%`);
      });

      if (progress < 1) {
        window.requestAnimationFrame(tick);
        return;
      }

      if (total) total.textContent = `≈${targetTotal}%`;
      bars.forEach((bar) => bar.style.setProperty("--bar-width", `${Number(bar.dataset.barTarget || 0)}%`));
    };

    window.requestAnimationFrame(tick);
  };

  const confidenceObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || entry.target.dataset.animated === "true") return;
        entry.target.dataset.animated = "true";
        animateConfidenceCard(entry.target);
      });
    },
    { threshold: 0.45 },
  );

  confidenceCards.forEach((card) => confidenceObserver.observe(card));
}

const playgroundPage = document.querySelector(".playground-page");

if (playgroundPage) {
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const lerp = (current, target, amount) => current + (target - current) * amount;
  const rounded = (value, places = 0) => Number(value.toFixed(places));

  const hueToRgb = (hue) => {
    const chroma = 0.38;
    const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
    const match = 0.54;
    let red = 0;
    let green = 0;
    let blue = 0;

    if (hue < 60) [red, green, blue] = [chroma, x, 0];
    else if (hue < 120) [red, green, blue] = [x, chroma, 0];
    else if (hue < 180) [red, green, blue] = [0, chroma, x];
    else if (hue < 240) [red, green, blue] = [0, x, chroma];
    else if (hue < 300) [red, green, blue] = [x, 0, chroma];
    else [red, green, blue] = [chroma, 0, x];

    return [red, green, blue].map((channel) => Math.round((channel + match) * 185));
  };

  const setLampVariables = (hue, intensity) => {
    const rgb = hueToRgb(hue);
    playgroundPage.style.setProperty("--lamp-hue", rounded(hue));
    playgroundPage.style.setProperty("--lamp-intensity", rounded(intensity));
    playgroundPage.style.setProperty("--lamp-rgb", rgb.join(", "));
    playgroundPage.style.setProperty("--lamp-aura-size", `${rounded(108 + intensity * 1.1)}px`);
    playgroundPage.style.setProperty("--lamp-aura-alpha", rounded(0.16 + intensity * 0.0035, 3));
    playgroundPage.style.setProperty("--lamp-film-alpha", rounded(0.16 + intensity * 0.003, 3));
    playgroundPage.style.setProperty("--lamp-shadow", `${rounded(42 + intensity)}px`);
    playgroundPage.style.setProperty("--lamp-shadow-wide", `${rounded(90 + intensity * 1.5)}px`);
    playgroundPage.style.setProperty("--lamp-bulb-shadow", `${rounded(18 + intensity * 0.7)}px`);
  };

  document.querySelectorAll("video[data-video-src]").forEach((video) => {
    const source = video.dataset.videoSrc;
    if (!source) return;
    video.src = source;
    video.load();
    video.play().catch(() => {});
    video.addEventListener("loadeddata", () => video.classList.add("has-video"));
    video.addEventListener("error", () => {
      video.classList.remove("has-video");
      video.removeAttribute("src");
    });
  });

  const phygitalConsole = document.querySelector("[data-phygital-console]");

  if (phygitalConsole) {
    const knob = phygitalConsole.querySelector("[data-knob]");
    const hueSlider = phygitalConsole.querySelector("[data-color-slider]");
    const intensityOutput = phygitalConsole.querySelector("[data-intensity-output]");
    const hueOutput = phygitalConsole.querySelector("[data-hue-output]");

    let hue = Number(hueSlider?.value || 42);
    let intensity = Number(knob?.getAttribute("aria-valuenow") || 62);
    let displayIntensity = intensity;
    let displayHue = hue;
    let draggingKnob = false;

    if (!knob || !hueSlider) {
      setLampVariables(42, 62);
    } else {
      const updateKnobTarget = (event) => {
        const rect = knob.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const angle = Math.atan2(event.clientY - centerY, event.clientX - centerX) * (180 / Math.PI) + 90;
        const normalized = (angle + 360) % 360;
        intensity = clamp(((normalized + 140) % 360) / 280, 0, 1) * 100;
      };

      knob.addEventListener("pointerdown", (event) => {
        draggingKnob = true;
        knob.setPointerCapture(event.pointerId);
        updateKnobTarget(event);
      });

      knob.addEventListener("pointermove", (event) => {
        if (!draggingKnob) return;
        updateKnobTarget(event);
      });

      const releaseKnob = (event) => {
        if (!draggingKnob) return;
        draggingKnob = false;
        if (knob.hasPointerCapture(event.pointerId)) knob.releasePointerCapture(event.pointerId);
      };

      knob.addEventListener("pointerup", releaseKnob);
      knob.addEventListener("pointercancel", releaseKnob);
      knob.addEventListener("keydown", (event) => {
        const keySteps = {
          ArrowUp: 4,
          ArrowRight: 4,
          ArrowDown: -4,
          ArrowLeft: -4,
          Home: -100,
          End: 100,
        };

        if (!(event.key in keySteps)) return;
        event.preventDefault();
        intensity = event.key === "Home" || event.key === "End" ? clamp(keySteps[event.key], 0, 100) : clamp(intensity + keySteps[event.key], 0, 100);
      });

      hueSlider.addEventListener("input", () => {
        hue = Number(hueSlider.value);
        setLampVariables(hue, intensity);
      });

      const animateConsole = () => {
        displayIntensity = lerp(displayIntensity, intensity, draggingKnob ? 0.24 : 0.14);
        displayHue = lerp(displayHue, hue, 0.12);
        const knobAngle = -140 + displayIntensity * 2.8;

        knob.style.setProperty("--knob-angle", `${knobAngle}deg`);
        knob.setAttribute("aria-valuenow", String(Math.round(displayIntensity)));
        if (intensityOutput) intensityOutput.textContent = String(Math.round(displayIntensity));
        if (hueOutput) hueOutput.textContent = String(Math.round(displayHue));
        setLampVariables(displayHue, displayIntensity);
        window.requestAnimationFrame(animateConsole);
      };

      animateConsole();
    }
  } else {
    setLampVariables(42, 62);
  }

  const xrayCard = document.querySelector("[data-xray-card]");
  const xrayPlayer = xrayCard?.querySelector(".xray-player");

  if (xrayPlayer) {
    const moveSpot = (event) => {
      const rect = xrayPlayer.getBoundingClientRect();
      xrayPlayer.style.setProperty("--spot-x", `${event.clientX - rect.left}px`);
      xrayPlayer.style.setProperty("--spot-y", `${event.clientY - rect.top}px`);
    };

    xrayPlayer.addEventListener("pointerenter", (event) => {
      xrayPlayer.classList.add("is-active");
      moveSpot(event);
    });
    xrayPlayer.addEventListener("pointerleave", () => xrayPlayer.classList.remove("is-active"));
    xrayPlayer.addEventListener(
      "pointermove",
      moveSpot,
      { passive: true },
    );
  }

  const elasticSlider = document.querySelector("[data-elastic-slider]");

  if (elasticSlider) {
    const track = elasticSlider.querySelector("[data-elastic-track]");
    const thumb = elasticSlider.querySelector("[data-elastic-thumb]");
    const fill = elasticSlider.querySelector("[data-elastic-fill]");
    const valueNode = elasticSlider.querySelector("[data-elastic-value]");
    let target = 64;
    let position = 64;
    let velocity = 0;
    let dragging = false;
    let lastClientX = 0;
    let lastTime = performance.now();

    const setElasticTarget = (event) => {
      if (!track) return;
      const rect = track.getBoundingClientRect();
      target = clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100);
    };

    track?.addEventListener("pointerdown", (event) => {
      dragging = true;
      lastClientX = event.clientX;
      lastTime = performance.now();
      track.setPointerCapture(event.pointerId);
      setElasticTarget(event);
    });

    track?.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const now = performance.now();
      const dt = Math.max(now - lastTime, 16);
      velocity += ((event.clientX - lastClientX) / dt) * 5.5;
      lastClientX = event.clientX;
      lastTime = now;
      setElasticTarget(event);
    });

    const releaseElastic = (event) => {
      if (!dragging) return;
      dragging = false;
      velocity *= 2.7;
      if (track?.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    };

    track?.addEventListener("pointerup", releaseElastic);
    track?.addEventListener("pointercancel", releaseElastic);
    thumb?.addEventListener("keydown", (event) => {
      const keySteps = {
        ArrowUp: 4,
        ArrowRight: 4,
        ArrowDown: -4,
        ArrowLeft: -4,
        Home: -100,
        End: 100,
      };

      if (!(event.key in keySteps)) return;
      event.preventDefault();
      target = event.key === "Home" || event.key === "End" ? clamp(keySteps[event.key], 0, 100) : clamp(target + keySteps[event.key], 0, 100);
    });

    const animateElastic = () => {
      const stiffness = dragging ? 0.18 : 0.1;
      const damping = dragging ? 0.68 : 0.82;
      velocity += (target - position) * stiffness;
      velocity *= damping;
      position = clamp(position + velocity, 0, 100);
      if (position === 0 || position === 100) velocity *= -0.24;

      const stretch = clamp(1 + Math.abs(velocity) * 0.018, 1, 1.28);
      const compress = clamp(1 - Math.abs(velocity) * 0.008, 0.82, 1);
      elasticSlider.style.setProperty("--elastic-left", `${position}%`);
      elasticSlider.style.setProperty("--elastic-width", `${position}%`);
      elasticSlider.style.setProperty("--thumb-stretch-x", rounded(stretch, 3));
      elasticSlider.style.setProperty("--thumb-stretch-y", rounded(compress, 3));
      thumb?.setAttribute("aria-valuenow", String(Math.round(position)));
      if (valueNode) valueNode.textContent = String(Math.round(position));
      if (fill) fill.style.transform = `scaleX(${clamp(position / Math.max(target, 1), 0.92, 1.08)})`;

      window.requestAnimationFrame(animateElastic);
    };

    animateElastic();
  }

  const empathyForm = document.querySelector("[data-empathy-form]");

  if (empathyForm) {
    const usernameInput = empathyForm.querySelector("[data-empathy-name]");
    const passwordInput = empathyForm.querySelector("[data-empathy-password]");

    const updateEyePosition = () => {
      if (!usernameInput) return;
      const cursorIndex = usernameInput.selectionStart ?? usernameInput.value.length;
      const midpoint = Math.max(usernameInput.value.length / 2, 4);
      const faceX = clamp((cursorIndex - midpoint) * 2.4, -13, 13);
      empathyForm.style.setProperty("--eye-x", `${faceX}px`);
      empathyForm.style.setProperty("--mouth-x", `${clamp(faceX * 0.38, -4, 4)}px`);
      empathyForm.style.setProperty("--mouth-y", `${Math.abs(faceX) > 7 ? 1 : 0}px`);
    };

    const setLookingState = () => {
      empathyForm.classList.add("is-looking");
      empathyForm.classList.remove("is-private");
      updateEyePosition();
    };

    usernameInput?.addEventListener("input", setLookingState);
    usernameInput?.addEventListener("keyup", setLookingState);
    usernameInput?.addEventListener("click", setLookingState);

    usernameInput?.addEventListener("focus", () => {
      setLookingState();
    });

    passwordInput?.addEventListener("focus", () => {
      empathyForm.classList.remove("is-looking");
      empathyForm.style.setProperty("--eye-x", "0px");
      empathyForm.style.setProperty("--mouth-x", "0px");
      empathyForm.style.setProperty("--mouth-y", "0px");
      empathyForm.classList.add("is-private");
    });

    passwordInput?.addEventListener("blur", () => {
      empathyForm.classList.remove("is-private");
    });
  }

  const kineticCard = document.querySelector("[data-kinetic-type]");

  if (kineticCard) {
    const word = kineticCard.querySelector("[data-kinetic-word]");
    const weightNode = kineticCard.querySelector("[data-kinetic-weight]");
    const spaceNode = kineticCard.querySelector("[data-kinetic-space]");
    let targetWeight = 520;
    let targetSpace = 0.1;
    let currentWeight = targetWeight;
    let currentSpace = targetSpace;

    window.addEventListener(
      "pointermove",
      (event) => {
        targetWeight = 100 + (event.clientX / Math.max(window.innerWidth, 1)) * 800;
        targetSpace = -0.035 + (event.clientY / Math.max(window.innerHeight, 1)) * 0.18;
      },
      { passive: true },
    );

    const animateKinetic = () => {
      currentWeight = lerp(currentWeight, targetWeight, 0.085);
      currentSpace = lerp(currentSpace, targetSpace, 0.085);
      word?.style.setProperty("--kinetic-weight", String(Math.round(currentWeight)));
      word?.style.setProperty("--kinetic-space", `${currentSpace.toFixed(3)}em`);
      if (weightNode) weightNode.textContent = String(Math.round(currentWeight));
      if (spaceNode) spaceNode.textContent = currentSpace.toFixed(2);
      window.requestAnimationFrame(animateKinetic);
    };

    animateKinetic();
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      playgroundPage.style.setProperty("--page-glow-x", `${(event.clientX / Math.max(window.innerWidth, 1)) * 100}%`);
      playgroundPage.style.setProperty("--page-glow-y", `${(event.clientY / Math.max(window.innerHeight, 1)) * 100}%`);
    },
    { passive: true },
  );
}
