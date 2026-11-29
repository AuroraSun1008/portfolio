const languageControl = document.querySelector(".portfolio-language");

if (languageControl) {
  const alternate = languageControl.querySelector("a:not([aria-current])");
  const alternateUrl = new URL(alternate.href);
  const sharedAnchors = new Set(languageControl.dataset.otherLandmarks.split(" "));

  function updateAlternateLink() {
    const hash = window.location.hash;
    alternateUrl.hash = sharedAnchors.has(hash.slice(1)) ? hash : "";
    alternate.href = alternateUrl;
  }

  updateAlternateLink();
  window.addEventListener("hashchange", updateAlternateLink);
}
