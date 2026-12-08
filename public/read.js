const $ = (selector, root = document) => root.querySelector(selector);
const API_BASE_URL = window.Capacitor?.isNativePlatform?.()
  ? String(window.SCHOOL_LIBRARY_API_BASE_URL || "").replace(/\/+$/, "")
  : "";
const bookId = decodeURIComponent(location.pathname.split("/").filter(Boolean)[1] || "");
const state = {
  token: "", totalPages: 0, lastPage: 1, progress: 0, endAt: 0, currentPage: 1,
  mode: "vertical", zoom: 100, textPages: null,
};
let progressTimer;
let pageObserver;

function toast(message) {
  const node = $("#readerToast");
  node.textContent = message;
  node.classList.add("show");
  window.setTimeout(() => node.classList.remove("show"), 3000);
}
async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, credentials: "include", headers: options.headers || {} });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Reading session is unavailable");
  return data;
}
function fileUrl(page) {
  return `${API_BASE_URL}/api/read/${encodeURIComponent(bookId)}/page/${page}?token=${encodeURIComponent(state.token)}`;
}
function setZoom(value) {
  state.zoom = value;
  document.documentElement.style.setProperty("--reader-zoom", String(value));
  document.documentElement.style.setProperty("--reader-font-size", `${18 * value / 100}px`);
}
function renderPages() {
  const host = $("#readerPages");
  host.replaceChildren();
  const count = state.totalPages;
  for (let page = 1; page <= count; page += 1) {
    if (state.textPages) {
      const entry = document.createElement("article");
      entry.className = "reader-entry reader-text-page";
      entry.dataset.page = String(page);
      const text = state.textPages[page - 1];
      if (text) {
        const paragraph = document.createElement("p");
        paragraph.textContent = text;
        entry.append(paragraph);
      } else {
        const image = document.createElement("img");
        image.className = "reader-page";
        image.loading = "lazy";
        image.decoding = "async";
        image.draggable = false;
        image.dataset.src = fileUrl(page);
        image.dataset.page = String(page);
        entry.append(image);
      }
      const pageNumber = document.createElement("span");
      pageNumber.className = "reader-page-number";
      pageNumber.textContent = String(page);
      entry.append(pageNumber);
      host.append(entry);
    } else {
      const image = document.createElement("img");
      image.className = "reader-entry reader-page";
      image.loading = page <= state.lastPage + 2 ? "eager" : "lazy";
      image.decoding = "async";
      image.draggable = false;
      if (page <= state.lastPage + 2) image.src = fileUrl(page);
      else image.dataset.src = fileUrl(page);
      image.dataset.page = String(page);
      host.append(image);
    }
  }
  host.className = `reader-pages ${state.mode}${state.textPages ? " text" : ""}`;
  setZoom(state.zoom);
  if (state.mode === "vertical") host.parentElement.scrollTop = 0;
  window.setTimeout(() => jumpToPage(state.lastPage), 50);
}
function jumpToPage(page) {
  const entry = $(`.reader-entry[data-page="${page}"]`);
  if (!entry) return;
  state.currentPage = page;
  if (state.mode === "horizontal") entry.scrollIntoView({ behavior: "smooth", inline: "center" });
  else entry.scrollIntoView({ behavior: "auto", block: "start" });
  updateProgress();
}
function updateProgress() {
  const progress = state.totalPages ? Math.round((state.currentPage / state.totalPages) * 100) : 0;
  state.progress = progress;
  $("#readerPageCount").textContent = `${state.currentPage} / ${state.totalPages}`;
  $("#readerProgressBar").style.width = `${progress}%`;
  $("#readerDockPage").textContent = `${state.currentPage} / ${state.totalPages}`;
  window.clearTimeout(progressTimer);
  progressTimer = window.setTimeout(() => {
    api(`/api/read/${encodeURIComponent(bookId)}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page: state.currentPage, progress }),
    }).catch((error) => toast(error.message));
  }, 350);
}
function observePages() {
  const host = $("#readerPages");
  pageObserver?.disconnect();
  pageObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const node = entry.target;
      const image = node.matches("img") ? node : $(".reader-page", node);
      if (image && !image.src && image.dataset.src) image.src = image.dataset.src;
      state.currentPage = Number(node.dataset.page) || 1;
      updateProgress();
    });
  }, { root: $("#readerMain"), threshold: 0.55 });
  host.querySelectorAll(".reader-entry").forEach((entry) => pageObserver.observe(entry));
  host.onscroll = () => {
    if (state.mode !== "horizontal") return;
    const children = [...host.querySelectorAll(".reader-entry")];
    const center = host.scrollLeft + host.clientWidth / 2;
    let nearest = children[0];
    let distance = Infinity;
    children.forEach((image) => {
      const left = image.offsetLeft + image.offsetWidth / 2;
      const nextDistance = Math.abs(left - center);
      if (nextDistance < distance) { nearest = image; distance = nextDistance; }
    });
    if (nearest) {
      state.currentPage = Number(nearest.dataset.page) || 1;
      updateProgress();
    }
  };
}
async function init() {
  try {
    const result = await api(`/api/read/${encodeURIComponent(bookId)}/token`);
    state.token = result.token;
    state.totalPages = result.totalPages;
    state.lastPage = result.lastPage || 1;
    state.progress = result.progress || 0;
    state.endAt = result.endAt;
    $("#readerTitle").textContent = result.title || "Kitob";
    $("#readerWatermark").textContent = `${result.readerName || "O‘quvchi"} · **${result.readerPhoneLastTwo || "00"}`;
    if (result.textAvailable) {
      const text = await api(`/api/read/${encodeURIComponent(bookId)}/text?token=${encodeURIComponent(state.token)}`);
      if (!Array.isArray(text.pages) || text.pages.length !== state.totalPages) {
        throw new Error("Kitob matnini o‘qib bo‘lmadi.");
      }
      state.textPages = text.pages.map((page) => typeof page === "string" ? page : "");
    }
    $("#readerLoading").remove();
    renderPages();
    observePages();
  } catch (error) {
    $("#readerLoading").textContent = error.message;
  }
}
$("#readerBack").addEventListener("click", () => history.length > 1 ? history.back() : location.assign("/"));
$("#readerMenu").addEventListener("click", () => { $("#readerSettings").classList.add("open"); $("#readerSettings").setAttribute("aria-hidden", "false"); });
$("#readerSettingsClose").addEventListener("click", () => { $("#readerSettings").classList.remove("open"); $("#readerSettings").setAttribute("aria-hidden", "true"); });
$("#readerMode").addEventListener("change", (event) => { state.mode = event.target.value; renderPages(); observePages(); });
$("#readerTheme").addEventListener("change", (event) => { document.body.dataset.theme = event.target.value === "light" ? "" : event.target.value; });
$("#readerZoom").addEventListener("input", (event) => {
  setZoom(Number(event.target.value));
});
$("#readerBrightness").addEventListener("input", (event) => {
  const value = Number(event.target.value);
  $("#readerBrightnessOverlay").style.opacity = String((100 - value) / 100 * .58);
});
$("#readerPrevious").addEventListener("click", () => jumpToPage(Math.max(1, state.currentPage - 1)));
$("#readerNext").addEventListener("click", () => jumpToPage(Math.min(state.totalPages, state.currentPage + 1)));
$("#readerZoomOut").addEventListener("click", () => {
  setZoom(Math.max(70, state.zoom - 10));
  $("#readerZoom").value = String(state.zoom);
});
$("#readerModeVertical").addEventListener("click", () => {
  const nextMode = state.mode === "vertical" ? "horizontal" : "vertical";
  state.mode = nextMode;
  $("#readerMode").value = nextMode;
  renderPages();
  observePages();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight" || event.key === "PageDown") {
    event.preventDefault();
    jumpToPage(Math.min(state.totalPages, state.currentPage + 1));
  }
  if (event.key === "ArrowLeft" || event.key === "PageUp") {
    event.preventDefault();
    jumpToPage(Math.max(1, state.currentPage - 1));
  }
});
document.addEventListener("contextmenu", (event) => event.preventDefault());
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && ["p", "s", "c"].includes(event.key.toLowerCase())) event.preventDefault();
});
document.addEventListener("dragstart", (event) => event.preventDefault());
init();
