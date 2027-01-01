// Safari can reuse older HTML for a long time on the local static server.
// Keep preview links on the same navigation revision without changing public URLs.
if (["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)) {
  for (const link of document.querySelectorAll('a[href^="./"]')) {
    const href = link.getAttribute("href");
    const page = href.split(/[?#]/)[0];
    if (!/^\.\/(?:index|about|case-[a-z]+)(?:-zh)?\.html$/.test(page)) continue;
    const params = new URLSearchParams(link.search);
    params.set("nav", "2");
    link.setAttribute("href", page + "?" + params + link.hash);
  }
}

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
