import { freshCmsSeed } from "./cms-seed.js";

const params = new URLSearchParams(location.search);
const locale = params.get("lang") === "ar" ? "ar" : "en";
let cmsPromise;

function pick(value, language = locale) {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value[language] ?? value.en ?? value.ar ?? "";
}

function setMultiline(element, value) {
  const lines = String(value).split(/\n+/).filter(Boolean);
  const directSpans = [...element.children].filter((child) => child.tagName === "SPAN");
  if (directSpans.length) {
    lines.forEach((line, index) => {
      let span = directSpans[index];
      if (!span) {
        span = document.createElement("span");
        element.append(span);
      }
      const inner = span.querySelector("i");
      (inner || span).textContent = line;
      span.hidden = false;
    });
    directSpans.slice(lines.length).forEach((span) => { span.hidden = true; });
    return;
  }

  element.replaceChildren();
  lines.forEach((line, index) => {
    if (index) element.append(document.createElement("br"));
    element.append(document.createTextNode(line));
  });
}

function applyField(field) {
  const element = document.querySelector(field.selector);
  if (!element) return;
  const value = field.type === "image" ? field.value : pick(field.value);

  if (field.attribute) {
    element.setAttribute(field.attribute, value);
    return;
  }
  if (field.type === "textarea") setMultiline(element, value);
  else element.textContent = value;
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "other";
}

function applySettings(settings) {
  const email = settings.email;
  const phoneDisplay = settings.phoneDisplay;
  const phoneLink = settings.phoneLink;
  const locationText = pick(settings.location);
  const whatsappMessage = pick(settings.whatsappMessage);
  const whatsappHref = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;

  document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
    link.href = `mailto:${email}`;
    const value = link.querySelector("span") || link;
    value.textContent = email;
  });
  document.querySelectorAll('a[href^="tel:"]').forEach((link) => {
    link.href = `tel:${phoneLink}`;
    const value = link.querySelector("span") || link;
    value.textContent = phoneDisplay;
  });
  document.querySelectorAll('a[href*="instagram.com"]').forEach((link) => {
    link.href = settings.instagramUrl;
    if (link.textContent.includes("@")) link.textContent = `Instagram / ${settings.instagramHandle}`;
  });
  document.querySelectorAll('a[href^="https://wa.me"]').forEach((link) => { link.href = whatsappHref; });

  document.querySelectorAll(".footer__column > div span").forEach((element) => { element.textContent = locationText; });
  document.querySelectorAll(".mobile-menu > p").forEach((element) => {
    element.replaceChildren(document.createTextNode(locationText), document.createElement("br"), document.createTextNode(email));
  });

  const homeContactLinks = document.querySelectorAll(".contact__details a");
  if (homeContactLinks[0]) {
    homeContactLinks[0].href = `mailto:${email}`;
    homeContactLinks[0].textContent = email;
  }
  if (homeContactLinks[1]) {
    homeContactLinks[1].href = `tel:${phoneLink}`;
    homeContactLinks[1].textContent = phoneDisplay;
  }

  if (document.body.classList.contains("home-page") || document.querySelector(".hero")) {
    document.title = pick(settings.seo?.title);
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = pick(settings.seo?.description);
  }
}

function renderHomeServices(services) {
  const list = document.querySelector(".service-list");
  if (!list) return;
  const visible = services.filter((service) => service.status !== "draft").sort((a, b) => a.order - b.order);
  list.innerHTML = visible.map((service, index) => `
    <article>
      <span class="service-list__number">${String(index + 1).padStart(2, "0")}</span>
      <h3>${pick(service.name)}</h3>
      <p>${pick(service.summary)}</p>
      <span class="service-list__ar" lang="ar" dir="rtl">${service.name?.ar || pick(service.name)}</span>
    </article>
  `).join("");
}

function renderServiceShowcase(services) {
  const sticky = document.querySelector(".service-showcase__sticky");
  if (!sticky) return;
  sticky.querySelectorAll(".service-chapter").forEach((chapter) => chapter.remove());
  const visible = services.filter((service) => service.status !== "draft").sort((a, b) => a.order - b.order);
  const showcase = document.querySelector(".service-showcase");
  if (showcase) showcase.style.setProperty("--service-count", String(Math.max(1, visible.length)));
  const status = sticky.querySelector(".service-showcase__status");
  if (status) status.textContent = `01 — ${String(visible.length).padStart(2, "0")}`;

  visible.forEach((service, index) => {
    const article = document.createElement("article");
    article.className = `service-chapter${index === 0 ? " is-active" : ""}`;
    article.dataset.service = String(index + 1).padStart(2, "0");
    article.innerHTML = `
      <div class="service-chapter__media" data-cursor="${locale === "ar" ? "عرض" : "Explore"}">
        <img src="${service.image}" alt="${pick(service.name)}" loading="lazy" decoding="async" />
      </div>
      <div class="service-chapter__copy">
        <span class="service-chapter__number">${String(index + 1).padStart(2, "0")}</span>
        <p class="service-chapter__arabic" lang="ar" dir="rtl">${service.name?.ar || pick(service.name)}</p>
        <h2>${pick(service.name)}</h2>
        <p>${pick(service.description)}</p>
        <div class="service-chapter__tags">${(service.tags || []).map((tag) => `<span>${pick(tag)}</span>`).join("")}</div>
      </div>`;
    sticky.append(article);
  });
}

const cardClasses = ["archive-card--wide", "archive-card--wide", "", "archive-card--portrait", "archive-card--wide", "", "archive-card--portrait archive-card--arch"];

function renderProjectArchive(projects) {
  const grid = document.querySelector(".project-grid");
  const filterWrap = document.querySelector(".project-filter__buttons");
  if (!grid || !filterWrap) return;
  const visible = projects.filter((project) => project.status !== "draft").sort((a, b) => a.order - b.order);
  const categoryCounts = visible.reduce((counts, project) => {
    const key = slugify(project.category?.en || pick(project.category, "en"));
    counts.set(key, { label: project.category?.en || pick(project.category), count: (counts.get(key)?.count || 0) + 1 });
    return counts;
  }, new Map());

  filterWrap.innerHTML = [
    `<button type="button" data-filter="all" aria-pressed="true">All <sup>${String(visible.length).padStart(2, "0")}</sup></button>`,
    ...[...categoryCounts.entries()].map(([key, item]) => `<button type="button" data-filter="${key}" aria-pressed="false">${locale === "ar" ? (visible.find((project) => slugify(project.category?.en) === key)?.category?.ar || item.label) : item.label} <sup>${String(item.count).padStart(2, "0")}</sup></button>`),
  ].join("");

  grid.innerHTML = visible.map((project, index) => {
    const categoryKey = slugify(project.category?.en || pick(project.category, "en"));
    const meta = [pick(project.category), pick(project.location)].filter(Boolean).join(" · ");
    return `
      <article class="archive-card ${cardClasses[index % cardClasses.length]}" data-categories="${categoryKey}" data-project="${project.slug}">
        <div class="archive-card__media"><img src="${project.cover || project.gallery?.[0]?.url || ""}" alt="${pick(project.coverAlt)}" loading="${index ? "lazy" : "eager"}" decoding="async" /></div>
        <div class="archive-card__meta"><span>${String(index + 1).padStart(2, "0")}</span><div><h2>${pick(project.name)}</h2><p>${meta}</p></div><small>${pick(project.scope)}</small></div>
      </article>`;
  }).join("");

  const result = document.querySelector(".project-filter__result span");
  if (result) result.textContent = String(visible.length).padStart(2, "0");
}

function renderFeaturedProjects(projects) {
  const track = document.querySelector(".projects-track");
  if (!track) return;
  const featured = projects.filter((project) => project.status !== "draft" && project.featured).sort((a, b) => a.order - b.order);
  const visible = featured.length ? featured : projects.filter((project) => project.status !== "draft").slice(0, 5);
  track.innerHTML = visible.map((project, index) => {
    const meta = [pick(project.category), pick(project.location)].filter(Boolean).join(" · ");
    return `
      <article class="project-card${index % 3 === 1 ? " project-card--tall" : ""}" data-cursor="${locale === "ar" ? "عرض" : "View"}" data-project="${project.slug}">
        <div class="project-card__media"><img src="${project.cover || project.gallery?.[0]?.url || ""}" alt="${pick(project.coverAlt)}" loading="lazy" decoding="async" /></div>
        <div class="project-card__meta"><span>${String(index + 1).padStart(2, "0")} / ${String(visible.length).padStart(2, "0")}</span><h3>${pick(project.name)}</h3><p>${meta}</p></div>
      </article>`;
  }).join("");
}

export async function loadCms() {
  if (!cmsPromise) {
    cmsPromise = (async () => {
      try {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 2400);
        const response = await fetch("/api/cms/content", {
          cache: "no-store",
          headers: { Accept: "application/json" },
          signal: controller.signal,
        });
        window.clearTimeout(timeout);
        if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("CMS unavailable");
        const content = await response.json();
        if (!content?.settings || !Array.isArray(content.projects)) throw new Error("Invalid CMS content");
        return content;
      } catch {
        return freshCmsSeed();
      }
    })();
  }
  return cmsPromise;
}

export async function hydrateCms(page) {
  const cms = await loadCms();
  applySettings(cms.settings);
  cms.pages?.[page]?.fields?.forEach(applyField);
  if (page === "home") {
    renderHomeServices(cms.services || []);
    renderFeaturedProjects(cms.projects || []);
  }
  if (page === "services") renderServiceShowcase(cms.services || []);
  if (page === "projects") renderProjectArchive(cms.projects || []);
  document.documentElement.dataset.cmsReady = "true";
  return cms;
}

export { pick as cmsValue };
