import "./easter-eggs.css";
import homeEgg from "./assets/easter-eggs/home-bradley.png";
import shinyWarEgg from "./assets/easter-eggs/shinywar-ditto.png";

const HOME_WINDOW_MS = 10_000;
const SHINY_WINDOW_MS = 10_000;
const DISPLAY_MS = 5_000;

const SHINY_SEQUENCE = ["synthèse", "items", "ditto", "alphas", "breeder", "gtl"] as const;

let homeClicks: number[] = [];
let shinyClicks: { key: string; at: number }[] = [];
let overlayTimer: number | null = null;

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function getClickedLabel(target: EventTarget | null): string {
  if (!(target instanceof Element)) return "";

  const clickable =
    target.closest(
      'button, a, [role="button"], [role="tab"], [data-tab], [data-section], [data-page]'
    ) ?? target;

  const candidates = [
    clickable.getAttribute("aria-label"),
    clickable.getAttribute("title"),
    clickable.getAttribute("data-tab"),
    clickable.getAttribute("data-section"),
    clickable.getAttribute("data-page"),
    clickable.textContent,
  ];

  for (const value of candidates) {
    if (value && value.trim()) return normalize(value);
  }

  return "";
}

function showEgg(src: string, alt: string) {
  document.getElementById("alya-easter-egg-overlay")?.remove();

  if (overlayTimer !== null) {
    window.clearTimeout(overlayTimer);
    overlayTimer = null;
  }

  const overlay = document.createElement("div");
  overlay.id = "alya-easter-egg-overlay";
  overlay.className = "alya-easter-egg-overlay";
  overlay.setAttribute("aria-hidden", "true");

  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  img.className = "alya-easter-egg-image";

  overlay.appendChild(img);
  document.body.appendChild(overlay);

  requestAnimationFrame(() => {
    overlay.classList.add("alya-easter-egg-visible");
  });

  overlayTimer = window.setTimeout(() => {
    overlay.classList.remove("alya-easter-egg-visible");
    window.setTimeout(() => overlay.remove(), 220);
    overlayTimer = null;
  }, DISPLAY_MS);
}

function registerHomeClick(now: number) {
  homeClicks = homeClicks.filter((at) => now - at <= HOME_WINDOW_MS);
  homeClicks.push(now);

  if (homeClicks.length >= 5) {
    const lastFive = homeClicks.slice(-5);
    if (lastFive[lastFive.length - 1] - lastFive[0] <= HOME_WINDOW_MS) {
      homeClicks = [];
      shinyClicks = [];
      showEgg(homeEgg, "Bradley est une mandarine");
    }
  }
}

function registerShinyClick(key: string, now: number) {
  shinyClicks = shinyClicks.filter((entry) => now - entry.at <= SHINY_WINDOW_MS);
  shinyClicks.push({ key, at: now });

  if (shinyClicks.length > SHINY_SEQUENCE.length) {
    shinyClicks = shinyClicks.slice(-SHINY_SEQUENCE.length);
  }

  const keys = shinyClicks.map((entry) => entry.key);
  const candidate = keys.slice(-SHINY_SEQUENCE.length);

  if (
    candidate.length === SHINY_SEQUENCE.length &&
    candidate.every((value, index) => value === SHINY_SEQUENCE[index])
  ) {
    const entries = shinyClicks.slice(-SHINY_SEQUENCE.length);
    if (entries[entries.length - 1].at - entries[0].at <= SHINY_WINDOW_MS) {
      homeClicks = [];
      shinyClicks = [];
      showEgg(shinyWarEgg, "Farm tes ditto toi");
      return;
    }
  }

  // If the current sequence can no longer be a prefix, keep only a possible new start.
  const current = shinyClicks.map((entry) => entry.key);
  const prefixMatches = current.every(
    (value, index) => index < SHINY_SEQUENCE.length && value === SHINY_SEQUENCE[index]
  );

  if (!prefixMatches && key !== SHINY_SEQUENCE[0]) {
    shinyClicks = [];
  } else if (!prefixMatches && key === SHINY_SEQUENCE[0]) {
    shinyClicks = [{ key, at: now }];
  }
}

function onDocumentClick(event: MouseEvent) {
  const label = getClickedLabel(event.target);
  if (!label) return;

  const now = Date.now();

  if (label.includes("accueil")) {
    registerHomeClick(now);
  }

  const shinyKey =
    label.includes("breeder")
      ? "breeder"
      : /\bgtl\b/.test(label)
        ? "gtl"
        : label.includes("items")
          ? "items"
          : label.includes("ditto")
            ? "ditto"
            : null;

  if (shinyKey) registerShinyClick(shinyKey, now);
}

if (typeof document !== "undefined") {
  document.addEventListener("click", onDocumentClick, true);
}
