import "./admin.css";
import { Clerk } from "@clerk/clerk-js";
import { upload } from "@vercel/blob/client";
import { freshCmsSeed } from "./cms-seed.js";

const authGate = document.querySelector("#auth-gate");
const authMount = document.querySelector("#auth-mount");
const shell = document.querySelector("#admin-shell");
const view = document.querySelector("#admin-view");
const viewTitle = document.querySelector("#view-title");
const viewKicker = document.querySelector("#view-kicker");
const publishButton = document.querySelector("#publish-button");
const statusElement = document.querySelector(".system-status");
const statusText = document.querySelector("#system-status");
const toastElement = document.querySelector("#toast");
const fileInput = document.querySelector("#global-file-input");
const uploadProgress = document.querySelector("#upload-progress");

const state = {
  cms: freshCmsSeed(),
  clerk: null,
  demo: false,
  dirty: false,
  etag: null,
  storageConfigured: true,
  activeView: "overview",
  pageKey: "home",
  serviceId: null,
  projectId: null,
  projectSearch: "",
  media: [],
  mediaLoading: false,
  uploadAction: null,
};

const viewMeta = {
  overview: ["Overview", "Content at a glance"],
  pages: ["Pages", "Edit the website story"],
  services: ["Services", "Manage capabilities"],
  projects: ["Projects", "Manage the project archive"],
  media: ["Media", "Uploaded image library"],
  settings: ["Settings", "Contact, social and SEO"],
};

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  })[character]);
}

function escapeAttr(value = "") {
  return escapeHtml(value).replace(/`/g, "&#96;");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || `item-${Date.now()}`;
}

function getPath(path) {
  return path.split(".").reduce((value, key) => value?.[key], state.cms);
}

function setPath(path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  const target = keys.reduce((object, key) => object[key], state.cms);
  target[last] = value;
  markDirty();
}

function markDirty() {
  state.dirty = true;
  statusElement.classList.add("is-dirty");
  statusText.textContent = "Unpublished changes";
  publishButton.querySelector("span").textContent = "Publish changes";
}

function markSaved() {
  state.dirty = false;
  statusElement.classList.remove("is-dirty");
  statusText.textContent = state.storageConfigured ? "Published" : "Setup required";
  publishButton.querySelector("span").textContent = "Published";
}

let toastTimer;
function toast(message, error = false) {
  window.clearTimeout(toastTimer);
  toastElement.textContent = message;
  toastElement.classList.toggle("is-error", error);
  toastElement.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toastElement.classList.remove("is-visible"), 3600);
}

function formatDate(value) {
  if (!value) return "Not published through CMS yet";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function formatBytes(value = 0) {
  if (!value) return "0 KB";
  const units = ["B", "KB", "MB", "GB"];
  const unit = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  return `${(value / (1024 ** unit)).toFixed(unit ? 1 : 0)} ${units[unit]}`;
}

async function loadClerkUi(publishableKey) {
  const clerkDomain = atob(publishableKey.split("_")[2]).slice(0, -1);
  if (!window.__internal_ClerkUICtor) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://${clerkDomain}/npm/@clerk/ui@1/dist/ui.browser.js`;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load the sign-in interface."));
      document.head.append(script);
    });
  }
}

async function authToken() {
  if (state.demo) return null;
  return state.clerk?.session?.getToken() || null;
}

async function cmsRequest(path, options = {}) {
  const token = await authToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(path, { ...options, headers, cache: "no-store" });
  const isJson = response.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await response.json() : null;
  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.code = data?.code;
    throw error;
  }
  return { data, response };
}

async function loadContent() {
  if (state.demo) {
    state.cms = freshCmsSeed();
    state.storageConfigured = false;
    return;
  }
  try {
    const { data, response } = await cmsRequest("/api/cms/content");
    state.cms = data;
    state.etag = response.headers.get("etag");
  } catch (error) {
    if ([404, 503].includes(error.status)) {
      state.cms = freshCmsSeed();
      state.storageConfigured = error.status !== 503;
      return;
    }
    throw error;
  }
}

function showSetup(errorMessage) {
  authMount.innerHTML = `
    <div class="setup-card">
      <strong>CMS setup is required</strong>
      <p>${escapeHtml(errorMessage || "Connect Clerk and add the Vite publishable key to open the dashboard securely.")}</p>
      ${location.hostname === "localhost" || location.hostname === "127.0.0.1" ? '<button type="button" id="demo-dashboard">Open local demo</button>' : ""}
    </div>`;
  document.querySelector("#demo-dashboard")?.addEventListener("click", () => {
    state.demo = true;
    startDashboard();
  });
}

async function initializeAuth() {
  const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
    || import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  if (!key) {
    showSetup("Connect Clerk to the Vercel project so its publishable and secret keys are available.");
    return;
  }

  try {
    await loadClerkUi(key);
    state.clerk = new Clerk(key);
    await state.clerk.load({ ui: { ClerkUI: window.__internal_ClerkUICtor } });
    if (!state.clerk.isSignedIn) {
      authMount.replaceChildren();
      state.clerk.mountSignIn(authMount, {
        fallbackRedirectUrl: "/admin.html",
        appearance: {
          variables: { colorPrimary: "#202321", colorText: "#171918", borderRadius: "12px" },
        },
      });
      return;
    }
    await startDashboard();
  } catch (error) {
    showSetup(error.message);
  }
}

async function startDashboard() {
  authMount.innerHTML = '<div class="cms-loader"><span></span><p>Loading website content…</p></div>';
  try {
    await loadContent();
    authGate.hidden = true;
    shell.hidden = false;
    if (state.clerk) state.clerk.mountUserButton(document.querySelector("#user-button"));
    markSaved();
    render();
  } catch (error) {
    showSetup(error.message);
  }
}

function localizedFields(label, path, value, textarea = false) {
  const tag = textarea ? "textarea" : "input";
  return `
    <label class="field field--full"><span>${escapeHtml(label)}</span>
      <div class="localized-grid">
        <label class="field"><small>English</small><${tag} ${textarea ? "" : 'type="text"'} data-path="${path}.en">${textarea ? escapeHtml(value?.en || "") : ""}</${tag}>${textarea ? "" : `<template data-input-value="${escapeAttr(value?.en || "")}"></template>`}</label>
        <label class="field"><small>العربية</small><${tag} ${textarea ? "" : 'type="text"'} dir="rtl" data-path="${path}.ar">${textarea ? escapeHtml(value?.ar || "") : ""}</${tag}>${textarea ? "" : `<template data-input-value="${escapeAttr(value?.ar || "")}"></template>`}</label>
      </div>
    </label>`;
}

function imageField(label, path, value) {
  const isVideo = /\.(mp4|webm)(\?|$)/i.test(value || "");
  return `
    <div class="field field--full"><span>${escapeHtml(label)}</span>
      <div class="image-field">
        <div class="image-field__preview">${isVideo ? `<video src="${escapeAttr(value)}" muted playsinline></video>` : `<img src="${escapeAttr(value)}" alt="" />`}</div>
        <div class="image-field__controls">
          <label class="field"><small>Image URL</small><input type="url" data-path="${path}" value="${escapeAttr(value)}" /></label>
          <button type="button" class="button" data-upload-path="${path}">Upload replacement</button>
        </div>
      </div>
    </div>`;
}

function hydrateInputValues(scope = view) {
  scope.querySelectorAll("template[data-input-value]").forEach((template) => {
    const input = template.previousElementSibling;
    input.value = template.dataset.inputValue;
    template.remove();
  });
}

function bindPaths(scope = view) {
  hydrateInputValues(scope);
  scope.querySelectorAll("[data-path]").forEach((input) => {
    const eventName = input.matches("select,[type=checkbox]") ? "change" : "input";
    input.addEventListener(eventName, () => {
      const value = input.type === "checkbox" ? input.checked : input.type === "number" ? Number(input.value) : input.value;
      setPath(input.dataset.path, value);
    });
  });
  scope.querySelectorAll("[data-upload-path]").forEach((button) => {
    button.addEventListener("click", () => chooseUpload(async (files) => {
      const blob = await uploadFile(files[0]);
      setPath(button.dataset.uploadPath, blob.url);
      render();
    }));
  });
}

function renderOverview() {
  const publishedProjects = state.cms.projects.filter((project) => project.status !== "draft").length;
  const galleryImages = state.cms.projects.reduce((total, project) => total + (project.gallery?.length || 0), 0);
  const publishedServices = state.cms.services.filter((service) => service.status !== "draft").length;
  view.innerHTML = `
    <div class="view-header"><div><h2>Good to see you.</h2><p>Manage everything visitors see on halamesk.com.</p></div></div>
    <div class="stats-grid">
      <article class="stat-card"><p>Published projects</p><strong>${publishedProjects}</strong><span>${state.cms.projects.length - publishedProjects} drafts</span></article>
      <article class="stat-card"><p>Project images</p><strong>${galleryImages}</strong><span>Across all galleries</span></article>
      <article class="stat-card"><p>Active services</p><strong>${publishedServices}</strong><span>Shown across the site</span></article>
      <article class="stat-card"><p>Content version</p><strong>${String(state.cms.version || 0).padStart(2, "0")}</strong><span>${escapeHtml(formatDate(state.cms.updatedAt))}</span></article>
    </div>
    <div class="overview-grid">
      <section class="panel"><h3>Quick actions</h3><div class="quick-actions">
        <button type="button" data-go="projects" data-new="project"><b>Add a project</b><span>Create details and upload a gallery</span></button>
        <button type="button" data-go="pages"><b>Edit homepage</b><span>Change copy and featured images</span></button>
        <button type="button" data-go="media"><b>Upload images</b><span>Add reusable media to the library</span></button>
        <button type="button" data-go="settings"><b>Update contact details</b><span>Social, phone, email and location</span></button>
      </div></section>
      <section class="panel"><h3>Publishing</h3><div class="activity-list">
        <div><b>${state.storageConfigured ? "Connected to live content" : "Infrastructure setup pending"}</b><span>${state.storageConfigured ? "Changes publish immediately" : "The dashboard is showing safe seed content"}</span></div>
        <div><b>Last publication</b><span>${escapeHtml(formatDate(state.cms.updatedAt))}</span></div>
        <div><b>Bilingual content</b><span>English and Arabic are edited side by side</span></div>
      </div></section>
    </div>`;
  view.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => {
    switchView(button.dataset.go);
    if (button.dataset.new === "project") addProject();
  }));
}

function renderPages() {
  const page = state.cms.pages[state.pageKey];
  view.innerHTML = `
    <div class="view-header"><div><h2>Page content</h2><p>Edit English and Arabic copy or replace imagery without touching the layout.</p></div><a class="button" href="${state.pageKey === "home" ? "/" : `/${state.pageKey}.html`}" target="_blank" rel="noreferrer">Preview page</a></div>
    <div class="page-tabs">${Object.entries(state.cms.pages).map(([key, item]) => `<button type="button" data-page="${key}" class="${key === state.pageKey ? "is-active" : ""}">${escapeHtml(item.label)}</button>`).join("")}</div>
    <div class="form-sections">${page.fields.map((item, index) => {
      const path = `pages.${state.pageKey}.fields.${index}.value`;
      if (item.type === "image") return `<section class="form-section">${imageField(item.label, path, item.value)}</section>`;
      return `<section class="form-section">${localizedFields(item.label, path, item.value, item.type === "textarea")}</section>`;
    }).join("")}</div>`;
  view.querySelectorAll("[data-page]").forEach((button) => button.addEventListener("click", () => {
    state.pageKey = button.dataset.page;
    render();
  }));
  bindPaths();
}

function addService() {
  const id = `service-${Date.now()}`;
  state.cms.services.push({
    id, order: state.cms.services.length + 1, status: "published",
    name: { en: "New service", ar: "خدمة جديدة" },
    summary: { en: "", ar: "" }, description: { en: "", ar: "" }, image: "",
    tags: [{ en: "", ar: "" }],
  });
  state.serviceId = id;
  markDirty();
  render();
}

function renderServices() {
  if (!state.serviceId && state.cms.services[0]) state.serviceId = state.cms.services[0].id;
  const index = state.cms.services.findIndex((service) => service.id === state.serviceId);
  const service = state.cms.services[index];
  const base = `services.${index}`;
  view.innerHTML = `
    <div class="view-header"><div><h2>Services</h2><p>Add, edit, order or temporarily hide a capability.</p></div><button type="button" class="button button--dark" id="add-service">Add service</button></div>
    <div class="split-layout">
      <div class="entity-list">${[...state.cms.services].sort((a,b) => a.order - b.order).map((item) => `<button type="button" class="entity-row ${item.id === state.serviceId ? "is-active" : ""}" data-service="${item.id}"><img src="${escapeAttr(item.image)}" alt="" /><span><strong>${escapeHtml(item.name.en)}</strong><span>${escapeHtml(item.name.ar)}</span></span><i>${String(item.order).padStart(2,"0")}</i></button>`).join("")}</div>
      <section class="panel entity-editor">${service ? `
        <div class="form-section__head"><h3>Edit service</h3><span>${escapeHtml(service.id)}</span></div>
        <div class="field-grid field-grid--three">
          <label class="field"><span>Order</span><input type="number" min="1" data-path="${base}.order" value="${service.order}" /></label>
          <label class="field"><span>Status</span><select data-path="${base}.status"><option value="published" ${service.status === "published" ? "selected" : ""}>Published</option><option value="draft" ${service.status === "draft" ? "selected" : ""}>Draft / hidden</option></select></label>
          <label class="field"><span>Internal ID</span><input type="text" value="${escapeAttr(service.id)}" disabled /></label>
          ${localizedFields("Service name", `${base}.name`, service.name)}
          ${localizedFields("Short homepage description", `${base}.summary`, service.summary, true)}
          ${localizedFields("Full service description", `${base}.description`, service.description, true)}
          ${imageField("Service image", `${base}.image`, service.image)}
          <label class="field field--full"><span>Tags</span><div class="localized-grid"><label class="field"><small>English — separated by commas</small><input type="text" data-tags="en" value="${escapeAttr((service.tags || []).map((tag) => tag.en).join(", "))}" /></label><label class="field"><small>العربية — مفصولة بفواصل</small><input type="text" dir="rtl" data-tags="ar" value="${escapeAttr((service.tags || []).map((tag) => tag.ar).join("، "))}" /></label></div></label>
        </div>
        <div class="editor-actions"><button type="button" class="button button--danger" id="delete-service">Delete service</button><span></span></div>` : '<div class="empty-editor"><p>Select a service to edit.</p></div>'}</section>
    </div>`;
  document.querySelector("#add-service").addEventListener("click", addService);
  view.querySelectorAll("[data-service]").forEach((button) => button.addEventListener("click", () => { state.serviceId = button.dataset.service; render(); }));
  if (service) {
    bindPaths();
    view.querySelectorAll("[data-tags]").forEach((input) => input.addEventListener("input", () => {
      const values = input.value.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean);
      const language = input.dataset.tags;
      const length = Math.max(values.length, service.tags.length);
      service.tags = Array.from({ length }, (_, tagIndex) => ({
        en: language === "en" ? (values[tagIndex] || "") : (service.tags[tagIndex]?.en || ""),
        ar: language === "ar" ? (values[tagIndex] || "") : (service.tags[tagIndex]?.ar || ""),
      })).filter((tag) => tag.en || tag.ar);
      markDirty();
    }));
    document.querySelector("#delete-service").addEventListener("click", () => {
      if (!confirm(`Delete ${service.name.en}?`)) return;
      state.cms.services.splice(index, 1);
      state.serviceId = state.cms.services[0]?.id || null;
      markDirty();
      render();
    });
  }
}

function addProject() {
  const id = `project-${Date.now()}`;
  state.cms.projects.push({
    id, slug: id, order: state.cms.projects.length + 1, status: "draft", featured: false,
    name: { en: "New project", ar: "مشروع جديد" }, category: { en: "Residential", ar: "سكني" },
    location: { en: "Riyadh", ar: "الرياض" }, scope: { en: "Interior Design", ar: "التصميم الداخلي" },
    description: { en: "", ar: "" }, cover: "", coverAlt: { en: "", ar: "" }, gallery: [],
  });
  state.projectId = id;
  markDirty();
  render();
}

function projectEditor(project, index) {
  const base = `projects.${index}`;
  return `
    <div class="form-section__head"><h3>Edit project</h3><span>${escapeHtml(project.slug)}</span></div>
    <div class="field-grid field-grid--three">
      <label class="field"><span>Order</span><input type="number" min="1" data-path="${base}.order" value="${project.order}" /></label>
      <label class="field"><span>Status</span><select data-path="${base}.status"><option value="published" ${project.status === "published" ? "selected" : ""}>Published</option><option value="draft" ${project.status === "draft" ? "selected" : ""}>Draft / hidden</option></select></label>
      <label class="checkbox-field"><input type="checkbox" data-path="${base}.featured" ${project.featured ? "checked" : ""} /><span>Feature on homepage</span></label>
      <label class="field field--full"><span>URL slug</span><input type="text" data-path="${base}.slug" value="${escapeAttr(project.slug)}" /><small>Lowercase letters and hyphens only</small></label>
      ${localizedFields("Project name", `${base}.name`, project.name)}
      ${localizedFields("Category", `${base}.category`, project.category)}
      ${localizedFields("Location", `${base}.location`, project.location)}
      ${localizedFields("Scope / services", `${base}.scope`, project.scope)}
      ${localizedFields("Project description", `${base}.description`, project.description, true)}
      ${imageField("Cover image", `${base}.cover`, project.cover)}
    </div>
    <section class="form-section" style="margin-top:18px">
      <div class="form-section__head"><h3>Project gallery</h3><span>${project.gallery.length} images</span></div>
      <div class="gallery-editor">
        ${project.gallery.map((image, imageIndex) => `<article class="gallery-item"><img src="${escapeAttr(image.url)}" alt="" /><div class="gallery-item__actions"><span><button type="button" data-gallery-up="${imageIndex}" aria-label="Move image up">←</button><button type="button" data-gallery-down="${imageIndex}" aria-label="Move image down">→</button></span><button type="button" data-gallery-remove="${imageIndex}">Remove</button></div></article>`).join("")}
        <button type="button" class="gallery-add" id="add-gallery-images">+ Add images</button>
      </div>
    </section>
    <div class="editor-actions"><button type="button" class="button button--danger" id="delete-project">Delete project</button><a class="button" href="/project.html?project=${encodeURIComponent(project.slug)}" target="_blank" rel="noreferrer">Preview project</a></div>`;
}

function renderProjects() {
  if (!state.projectId && state.cms.projects[0]) state.projectId = state.cms.projects[0].id;
  const index = state.cms.projects.findIndex((project) => project.id === state.projectId);
  const project = state.cms.projects[index];
  const filtered = state.cms.projects
    .filter((item) => `${item.name.en} ${item.category.en} ${item.location.en}`.toLowerCase().includes(state.projectSearch.toLowerCase()))
    .sort((a,b) => a.order - b.order);
  view.innerHTML = `
    <div class="view-header"><div><h2>Projects</h2><p>Create projects, curate galleries and choose featured work.</p></div><button type="button" class="button button--dark" id="add-project">Add project</button></div>
    <div class="split-layout">
      <div class="entity-list"><div class="entity-list__search"><input type="search" id="project-search" placeholder="Search projects" value="${escapeAttr(state.projectSearch)}" /></div>${filtered.map((item) => `<button type="button" class="entity-row ${item.id === state.projectId ? "is-active" : ""}" data-project-id="${item.id}"><img src="${escapeAttr(item.cover || item.gallery?.[0]?.url || "")}" alt="" /><span><strong>${escapeHtml(item.name.en)}</strong><span>${escapeHtml(item.category.en)} · ${escapeHtml(item.location.en)}</span></span><i>${item.status === "draft" ? "DRAFT" : String(item.order).padStart(2,"0")}</i></button>`).join("")}</div>
      <section class="panel entity-editor">${project ? projectEditor(project, index) : '<div class="empty-editor"><p>Select a project to edit.</p></div>'}</section>
    </div>`;
  document.querySelector("#add-project").addEventListener("click", addProject);
  document.querySelector("#project-search").addEventListener("input", (event) => { state.projectSearch = event.target.value; render(); document.querySelector("#project-search")?.focus(); });
  view.querySelectorAll("[data-project-id]").forEach((button) => button.addEventListener("click", () => { state.projectId = button.dataset.projectId; render(); }));
  if (!project) return;
  bindPaths();
  document.querySelector("#add-gallery-images").addEventListener("click", () => chooseUpload(async (files) => {
    for (const file of files) {
      const blob = await uploadFile(file);
      project.gallery.push({ id: `${project.id}-${Date.now()}-${project.gallery.length}`, url: blob.url, alt: { en: `${project.name.en} project image`, ar: `صورة مشروع ${project.name.ar}` } });
      if (!project.cover) project.cover = blob.url;
    }
    markDirty();
    render();
  }, true));
  view.querySelectorAll("[data-gallery-remove]").forEach((button) => button.addEventListener("click", () => {
    project.gallery.splice(Number(button.dataset.galleryRemove), 1);
    markDirty();
    render();
  }));
  view.querySelectorAll("[data-gallery-up]").forEach((button) => button.addEventListener("click", () => moveGallery(project, Number(button.dataset.galleryUp), -1)));
  view.querySelectorAll("[data-gallery-down]").forEach((button) => button.addEventListener("click", () => moveGallery(project, Number(button.dataset.galleryDown), 1)));
  document.querySelector("#delete-project").addEventListener("click", () => {
    if (!confirm(`Delete ${project.name.en} and remove it from the website? Uploaded media will remain in the Media library.`)) return;
    state.cms.projects.splice(index, 1);
    state.projectId = state.cms.projects[0]?.id || null;
    markDirty();
    render();
  });
}

function moveGallery(project, index, direction) {
  const target = index + direction;
  if (target < 0 || target >= project.gallery.length) return;
  [project.gallery[index], project.gallery[target]] = [project.gallery[target], project.gallery[index]];
  markDirty();
  render();
}

async function loadMedia() {
  if (state.demo) return;
  state.mediaLoading = true;
  render();
  try {
    const { data } = await cmsRequest("/api/cms/media");
    state.media = data.media.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  } catch (error) {
    toast(error.message, true);
  } finally {
    state.mediaLoading = false;
    render();
  }
}

function renderMedia() {
  view.innerHTML = `
    <div class="view-header"><div><h2>Media library</h2><p>Upload reusable project photography, renders and video.</p></div><button type="button" class="button button--dark" id="upload-media">Upload media</button></div>
    <div class="media-toolbar"><p>${state.mediaLoading ? "Loading your media…" : `${state.media.length} uploaded files · Vercel Blob`}</p><button type="button" class="button" id="refresh-media">Refresh</button></div>
    ${state.mediaLoading ? '<div class="empty-editor"><div class="cms-loader" style="color:#555"><span style="border-color:#bbb;border-top-color:#222"></span><p>Loading media…</p></div></div>' : `<div class="media-grid">${state.media.map((item) => {
      const isVideo = item.contentType?.startsWith("video/");
      return `<article class="media-card"><div class="media-card__preview">${isVideo ? `<video src="${escapeAttr(item.url)}" muted playsinline></video>` : `<img src="${escapeAttr(item.url)}" alt="" loading="lazy" />`}</div><div class="media-card__meta"><strong>${escapeHtml(item.pathname.split("/").pop())}</strong><span>${formatBytes(item.size)}</span></div><div class="media-card__actions"><button type="button" data-copy-url="${escapeAttr(item.url)}">Copy URL</button><button type="button" data-delete-media="${escapeAttr(item.pathname)}">Delete</button></div></article>`;
    }).join("")}</div>`}`;
  document.querySelector("#upload-media").addEventListener("click", () => chooseUpload(async (files) => {
    for (const file of files) await uploadFile(file);
    await loadMedia();
  }, true));
  document.querySelector("#refresh-media").addEventListener("click", loadMedia);
  view.querySelectorAll("[data-copy-url]").forEach((button) => button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(button.dataset.copyUrl);
    toast("Media URL copied");
  }));
  view.querySelectorAll("[data-delete-media]").forEach((button) => button.addEventListener("click", async () => {
    if (!confirm("Permanently delete this file? Make sure it is not used on a page or project.")) return;
    try {
      await cmsRequest("/api/cms/media", { method: "DELETE", body: JSON.stringify({ pathname: button.dataset.deleteMedia }) });
      state.media = state.media.filter((item) => item.pathname !== button.dataset.deleteMedia);
      toast("Media deleted");
      render();
    } catch (error) { toast(error.message, true); }
  }));
}

function renderSettings() {
  const settings = state.cms.settings;
  view.innerHTML = `
    <div class="view-header"><div><h2>Website settings</h2><p>Contact details and links update everywhere across the site.</p></div></div>
    <div class="form-sections">
      <section class="form-section"><div class="form-section__head"><h3>Contact details</h3></div><div class="field-grid">
        <label class="field"><span>Email</span><input type="email" data-path="settings.email" value="${escapeAttr(settings.email)}" /></label>
        <label class="field"><span>Phone — display</span><input type="text" data-path="settings.phoneDisplay" value="${escapeAttr(settings.phoneDisplay)}" /></label>
        <label class="field"><span>Phone — international link</span><input type="text" data-path="settings.phoneLink" value="${escapeAttr(settings.phoneLink)}" /></label>
        ${localizedFields("Location", "settings.location", settings.location)}
      </div></section>
      <section class="form-section"><div class="form-section__head"><h3>Social and messaging</h3></div><div class="field-grid">
        <label class="field"><span>Instagram URL</span><input type="url" data-path="settings.instagramUrl" value="${escapeAttr(settings.instagramUrl)}" /></label>
        <label class="field"><span>Instagram handle</span><input type="text" data-path="settings.instagramHandle" value="${escapeAttr(settings.instagramHandle)}" /></label>
        <label class="field"><span>WhatsApp number</span><input type="text" data-path="settings.whatsappNumber" value="${escapeAttr(settings.whatsappNumber)}" /></label>
        ${localizedFields("WhatsApp greeting", "settings.whatsappMessage", settings.whatsappMessage, true)}
      </div></section>
      <section class="form-section"><div class="form-section__head"><h3>Search appearance</h3></div><div class="field-grid">
        ${localizedFields("Website title", "settings.seo.title", settings.seo.title)}
        ${localizedFields("Website description", "settings.seo.description", settings.seo.description, true)}
      </div></section>
    </div>`;
  bindPaths();
}

function render() {
  const [title, kicker] = viewMeta[state.activeView];
  viewTitle.textContent = title;
  viewKicker.textContent = kicker;
  document.querySelectorAll(".admin-nav [data-view]").forEach((button) => button.classList.toggle("is-active", button.dataset.view === state.activeView));
  ({ overview: renderOverview, pages: renderPages, services: renderServices, projects: renderProjects, media: renderMedia, settings: renderSettings }[state.activeView])();
}

function switchView(nextView) {
  state.activeView = nextView;
  document.body.classList.remove("sidebar-open");
  render();
  view.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (nextView === "media" && !state.media.length && !state.mediaLoading) loadMedia();
}

function chooseUpload(action, multiple = false) {
  state.uploadAction = action;
  fileInput.multiple = multiple;
  fileInput.value = "";
  fileInput.click();
}

async function uploadFile(file) {
  if (state.demo) throw new Error("Connect Vercel Blob to upload media.");
  const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
  uploadProgress.hidden = false;
  uploadProgress.style.setProperty("--progress", "0%");
  uploadProgress.querySelector("b").textContent = "0%";
  try {
    const blob = await upload(`cms/media/${Date.now()}-${safeName}`, file, {
      access: "public",
      handleUploadUrl: "/api/cms/upload",
      multipart: file.size > 10 * 1024 * 1024,
      clientPayload: JSON.stringify({ filename: safeName }),
      onUploadProgress: ({ percentage }) => {
        const progress = `${Math.round(percentage)}%`;
        uploadProgress.style.setProperty("--progress", progress);
        uploadProgress.querySelector("b").textContent = progress;
      },
    });
    toast(`${file.name} uploaded`);
    return blob;
  } finally {
    window.setTimeout(() => { uploadProgress.hidden = true; }, 500);
  }
}

function validateCms() {
  const slugs = new Set();
  for (const project of state.cms.projects) {
    project.slug = slugify(project.slug);
    if (slugs.has(project.slug)) throw new Error(`Project URL “${project.slug}” is used more than once.`);
    slugs.add(project.slug);
    if (!project.name.en.trim()) throw new Error("Every project needs an English name.");
  }
  state.cms.services.forEach((service, index) => { service.order = Number(service.order || index + 1); });
}

async function publish() {
  if (!state.dirty) { toast("Everything is already published"); return; }
  try {
    validateCms();
    if (state.demo) throw new Error("This is the local preview. Connect Clerk and Vercel Blob to publish.");
    publishButton.disabled = true;
    publishButton.querySelector("span").textContent = "Publishing…";
    const headers = state.etag ? { "If-Match": state.etag } : {};
    const { data, response } = await cmsRequest("/api/cms/content", { method: "PUT", headers, body: JSON.stringify(state.cms) });
    state.cms = data;
    state.etag = response.headers.get("etag");
    state.storageConfigured = true;
    markSaved();
    toast("Website content published");
    render();
  } catch (error) {
    toast(error.message, true);
    publishButton.querySelector("span").textContent = "Publish changes";
  } finally {
    publishButton.disabled = false;
  }
}

document.querySelectorAll(".admin-nav [data-view]").forEach((button) => button.addEventListener("click", () => switchView(button.dataset.view)));
document.querySelector("#sidebar-toggle").addEventListener("click", () => document.body.classList.toggle("sidebar-open"));
document.querySelector("#sign-out").addEventListener("click", async () => {
  if (state.demo) { location.reload(); return; }
  await state.clerk.signOut({ redirectUrl: "/admin.html" });
});
publishButton.addEventListener("click", publish);
fileInput.addEventListener("change", async () => {
  if (!fileInput.files?.length || !state.uploadAction) return;
  try { await state.uploadAction([...fileInput.files]); }
  catch (error) { toast(error.message, true); }
  finally { state.uploadAction = null; }
});
window.addEventListener("beforeunload", (event) => {
  if (!state.dirty) return;
  event.preventDefault();
  event.returnValue = "";
});

initializeAuth();
