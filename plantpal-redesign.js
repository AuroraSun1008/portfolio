const app = document.querySelector("[data-app]");
const viewTriggers = document.querySelectorAll("[data-view-trigger]");
const views = document.querySelectorAll("[data-view]");
const navButtons = document.querySelectorAll(".bottom-nav [data-view-trigger]");
const viewTitle = document.querySelector("[data-view-title]");
const viewSubtitle = document.querySelector("[data-view-subtitle]");
const toast = document.querySelector("[data-toast]");
const toastIcon = document.querySelector("[data-toast-icon]");
const toastTitle = document.querySelector("[data-toast-title]");
const toastMessage = document.querySelector("[data-toast-message]");
const waterBadges = document.querySelectorAll("[data-water-badge]");
const waterCounts = document.querySelectorAll("[data-water-count]");
const needWaterCounts = document.querySelectorAll("[data-need-water]");
const cartBadges = document.querySelectorAll("[data-cart-badge]");
const cartCounts = document.querySelectorAll("[data-cart-count]");
const uploadCard = document.querySelector("[data-upload-card]");
const resultCard = document.querySelector("[data-result-card]");
const scanButton = document.querySelector("[data-scan-button]");
const fileInput = document.querySelector("[data-file-input]");
const identifyHeading = document.querySelector("[data-identify-heading]");
const identifyCopy = document.querySelector("[data-identify-copy]");

const titles = {
  home: "PlantPal",
  garden: "My Garden",
  watering: "Watering Check-In",
  identify: "Identify Your Plant",
  shop: "PlantPal Shop",
  journal: "Growth Journal",
};

const subtitles = {
  home: "Your plant care dashboard",
  garden: "Track plant health and care status",
  watering: "Review and complete today's reminders",
  identify: "Upload a photo for AI identification",
  shop: "Buy plants or recommended care tools",
  journal: "Keep a visual plant care record",
};

let duePlants = 3;
let cartItems = 2;
let toastTimer;

const showToast = (title, message, icon = "✓") => {
  window.clearTimeout(toastTimer);
  toastIcon.textContent = icon;
  toastTitle.textContent = title;
  toastMessage.textContent = message;
  toast.classList.add("show");
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 2700);
};

const setView = (nextView) => {
  if (!nextView) return;

  views.forEach((view) => {
    view.classList.toggle("active", view.dataset.view === nextView);
  });

  navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.viewTrigger === nextView);
  });

  viewTitle.textContent = titles[nextView] || titles.garden;
  viewSubtitle.textContent = subtitles[nextView] || subtitles.garden;
  app.dataset.currentView = nextView;
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const updateWaterCounts = () => {
  waterBadges.forEach((item) => {
    item.textContent = duePlants;
  });
  waterCounts.forEach((item) => {
    item.textContent = duePlants;
  });
  needWaterCounts.forEach((item) => {
    item.textContent = duePlants;
  });
};

const updateCart = () => {
  cartBadges.forEach((item) => {
    item.textContent = cartItems;
  });
  cartCounts.forEach((item) => {
    item.textContent = cartItems;
  });
};

viewTriggers.forEach((trigger) => {
  trigger.addEventListener("click", () => {
    setView(trigger.dataset.viewTrigger);
  });
});

document.querySelectorAll("[data-water-item]").forEach((button) => {
  button.addEventListener("click", () => {
    const plantName = button.dataset.waterItem;
    if (!button.classList.contains("done") && duePlants > 0) {
      duePlants -= 1;
      updateWaterCounts();
    }
    button.classList.add("done");
    showToast("Watering logged", `${plantName} has been marked as cared for today.`);
  });
});

document.querySelector("[data-water-all]")?.addEventListener("click", () => {
  duePlants = 0;
  updateWaterCounts();
  document.querySelectorAll(".water-task:not(.done)").forEach((task) => {
    task.classList.add("done");
    task.querySelector("em").textContent = "Done";
  });
  showToast("All reminders cleared", "PlantPal updated today's watering streak.");
});

const runScan = () => {
  uploadCard.classList.remove("result-ready");
  uploadCard.classList.add("scanning");
  resultCard.classList.remove("active");
  identifyHeading.textContent = "Scanning leaf shape...";
  identifyCopy.textContent = "PlantPal is comparing leaf pattern, growth habit, and visible pot context.";

  window.setTimeout(() => {
    uploadCard.classList.remove("scanning");
    uploadCard.classList.add("result-ready");
    resultCard.classList.add("active");
    identifyHeading.textContent = "Take or Upload a Photo";
    identifyCopy.textContent = "For best results, capture the entire plant or a clear view of the leaves.";
    showToast("Plant identified", "96% match with Spider Plant. Recommendations are ready.", "AI");
  }, 1700);
};

scanButton?.addEventListener("click", runScan);

fileInput?.addEventListener("change", () => {
  if (!fileInput.files?.length) return;
  runScan();
});

document.querySelector("[data-add-garden]")?.addEventListener("click", () => {
  showToast("Added to Garden", "Spider Plant now has a care schedule and journal page.");
  setView("home");
});

document.querySelectorAll("[data-add-cart]").forEach((button) => {
  button.addEventListener("click", () => {
    cartItems += 1;
    updateCart();
    showToast("Added to cart", `${button.dataset.addCart} is ready for checkout.`);
  });
});

document.querySelector("[data-bundle-button]")?.addEventListener("click", () => {
  cartItems += 4;
  updateCart();
  showToast("Kit added", "Spider Plant starter kit was added to your cart.");
});

document.querySelector("[data-cart-button]")?.addEventListener("click", () => {
  showToast("Cart preview", `${cartItems} items are in the simulated PlantPal cart.`);
});

document.querySelector("[data-coach-button]")?.addEventListener("click", () => {
  showToast("Care plan generated", "The coach adjusted watering by room humidity and sunlight.");
});

document.querySelector("[data-journal-button]")?.addEventListener("click", () => {
  showToast("Journal note created", "A new AI-assisted growth note was added for today.");
});

document.querySelectorAll(".segmented-control button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".segmented-control button").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
    showToast("Garden filtered", `${button.textContent} plants are shown.`);
  });
});

document.addEventListener("pointermove", (event) => {
  if (!window.matchMedia("(pointer: fine)").matches) return;
  const x = Math.round((event.clientX / window.innerWidth - 0.5) * 18);
  const y = Math.round((event.clientY / window.innerHeight - 0.5) * 18);
  document.documentElement.style.setProperty("--pointer-x", `${x}px`);
  document.documentElement.style.setProperty("--pointer-y", `${y}px`);
});

updateWaterCounts();
updateCart();
setView("home");
