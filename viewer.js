import * as pdfjsLib from "./vendor/pdfjs/pdf.mjs";

const pagesEl = document.querySelector("#pages");
const statusEl = document.querySelector("#status");
const titleEl = document.querySelector("#doc-title");
const pageLabel = document.querySelector("#page-label");
const zoomLabel = document.querySelector("#zoom-label");
const openWrap = document.querySelector("#open-wrap");
const fileInput = document.querySelector("#file");

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.mjs", import.meta.url).href;

const state = {
  pdf: null,
  zoom: 1,
  layoutRun: 0,
  originalUrl: "",
  tabId: null,
  observer: null,
  hasText: false,
  texts: new Map()
};

function assetUrl(path) {
  return new URL(path, import.meta.url).href;
}

function setStatus(text) {
  statusEl.hidden = !text;
  statusEl.textContent = text || "";
}

function filenameFromUrl(url) {
  try {
    const path = decodeURIComponent(new URL(url).pathname);
    const name = path.split("/").filter(Boolean).pop();
    return name || "PDF";
  } catch {
    return "PDF";
  }
}

function rememberTab(tabId) {
  state.tabId = tabId;
  if (tabId != null) globalThis.__BRAINSPACE_TAB_ID__ = tabId;
}

async function currentTabId() {
  if (!globalThis.chrome?.tabs?.getCurrent) return null;
  const tab = await chrome.tabs.getCurrent();
  return tab?.id ?? null;
}

function storageKey() {
  return state.originalUrl ? "brainspace-pdf:" + state.originalUrl : "";
}

function savePlace() {
  const key = storageKey();
  if (!key) return;
  const page = currentPageNumber();
  if (page) localStorage.setItem(key, String(page));
}

function currentPageNumber() {
  const pages = [...pagesEl.querySelectorAll(".page")];
  const top = pagesEl.scrollTop + 24;
  let current = 1;
  for (const page of pages) {
    if (page.offsetTop <= top) current = Number(page.dataset.page) || current;
    else break;
  }
  return current;
}

function updatePageLabel() {
  if (!state.pdf) {
    pageLabel.textContent = "–";
    return;
  }
  pageLabel.textContent = currentPageNumber() + " / " + state.pdf.numPages;
}

function selectionOn(pageEl) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return false;
  const node = selection.getRangeAt(0).commonAncestorContainer;
  const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
  return pageEl.contains(element);
}

async function drawPage(pageEl) {
  if (!state.pdf || pageEl.dataset.rendered === "1" || pageEl.dataset.busy === "1") return;
  const run = state.layoutRun;
  pageEl.dataset.busy = "1";
  try {
    const page = await state.pdf.getPage(Number(pageEl.dataset.page));
    if (run !== state.layoutRun) return;
    const scale = Number(pageEl.dataset.scale);
    const viewport = page.getViewport({ scale });
    const ratio = window.devicePixelRatio || 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width * ratio);
    canvas.height = Math.floor(viewport.height * ratio);
    const textEl = document.createElement("div");
    textEl.className = "textLayer";
    pageEl.replaceChildren(canvas, textEl);
    await page.render({
      canvas,
      viewport,
      transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0]
    }).promise;
    if (run !== state.layoutRun) return;
    const textLayer = new pdfjsLib.TextLayer({
      textContentSource: page.streamTextContent(),
      container: textEl,
      viewport
    });
    await textLayer.render();
    if (textLayer.textContentItemsStr.some((item) => String(item || "").trim())) state.hasText = true;
    pageEl.dataset.rendered = "1";
  } catch (error) {
    pageEl.dataset.rendered = "0";
    console.warn("Seite konnte nicht gezeichnet werden.", error);
  } finally {
    pageEl.dataset.busy = "0";
  }
}

function undrawFarPages() {
  const viewTop = pagesEl.scrollTop;
  const viewBottom = viewTop + pagesEl.clientHeight;
  const margin = pagesEl.clientHeight * 2;
  for (const pageEl of pagesEl.querySelectorAll(".page")) {
    if (pageEl.dataset.rendered !== "1") continue;
    const top = pageEl.offsetTop;
    const bottom = top + pageEl.offsetHeight;
    if (bottom < viewTop - margin || top > viewBottom + margin) {
      if (selectionOn(pageEl)) continue;
      pageEl.replaceChildren();
      pageEl.dataset.rendered = "0";
    }
  }
}

async function layOut() {
  if (!state.pdf) return;
  const run = ++state.layoutRun;
  const first = await state.pdf.getPage(1);
  const base = first.getViewport({ scale: 1 });
  const available = Math.max(280, pagesEl.clientWidth - 28);
  const scale = (available / base.width) * state.zoom;
  const pageEls = [];

  for (let number = 1; number <= state.pdf.numPages; number++) {
    const page = number === 1 ? first : await state.pdf.getPage(number);
    if (run !== state.layoutRun) return;
    const viewport = page.getViewport({ scale });
    const pageEl = document.createElement("div");
    pageEl.className = "page";
    pageEl.dataset.page = String(number);
    pageEl.dataset.scale = String(scale);
    pageEl.dataset.rendered = "0";
    pageEl.style.width = Math.floor(viewport.width) + "px";
    pageEl.style.height = Math.floor(viewport.height) + "px";
    pageEl.style.setProperty("--total-scale-factor", String(scale));
    pageEls.push(pageEl);
  }

  state.observer?.disconnect();
  pagesEl.replaceChildren(...pageEls);
  state.observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) drawPage(entry.target);
      }
    },
    { root: pagesEl, rootMargin: "900px 0px" }
  );
  for (const pageEl of pageEls) state.observer.observe(pageEl);
  zoomLabel.textContent = state.zoom === 1 ? "Breite" : Math.round(state.zoom * 100) + "%";
  updatePageLabel();
}

async function pageText(number) {
  if (state.texts.has(number)) return state.texts.get(number);
  const page = await state.pdf.getPage(number);
  const content = await page.getTextContent();
  const text = content.items
    .map((item) => item.str || "")
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  state.texts.set(number, text);
  return text;
}

function selectionPageNumber() {
  const selection = window.getSelection?.();
  let node = selection?.anchorNode || null;
  if (node?.nodeType === Node.TEXT_NODE) node = node.parentElement;
  const page = node?.closest?.(".page");
  return Number(page?.dataset.page || 0);
}

function textThroughSelection(pageEl, selectedText) {
  const selection = window.getSelection?.();
  if (pageEl && selection?.rangeCount) {
    try {
      const range = selection.getRangeAt(0);
      const before = document.createRange();
      before.selectNodeContents(pageEl);
      before.setEnd(range.endContainer, range.endOffset);
      const text = before.toString().replace(/\s+\n/g, "\n").trim();
      if (text) return text;
    } catch {
      /* Text der Seite unten verwenden */
    }
  }
  return "";
}

globalThis.brainspaceReadContext = async function brainspaceReadContext(selectedText) {
  if (!state.pdf) return "";
  const pageNumber = selectionPageNumber() || currentPageNumber();
  if (!pageNumber) return "";
  const pageEl = pagesEl.querySelector('.page[data-page="' + pageNumber + '"]');
  let current = textThroughSelection(pageEl, selectedText);
  if (!current) {
    const full = await pageText(pageNumber);
    const probe = String(selectedText || "").replace(/\s+/g, " ").trim().slice(0, 80);
    const at = probe ? full.indexOf(probe) : -1;
    current = at >= 0 ? full.slice(0, at + String(selectedText || "").length) : full;
  }
  const parts = current ? [current] : [];
  let total = current.length;
  for (let number = pageNumber - 1; number >= 1 && total < 28000; number--) {
    const text = await pageText(number);
    if (!text) continue;
    parts.unshift(text);
    total += text.length + 2;
  }
  return parts.join("\n\n").slice(-28000);
};

async function openPdf(data, originalUrl, title) {
  setStatus("PDF wird geladen…");
  state.hasText = false;
  state.texts = new Map();
  state.originalUrl = originalUrl || "";
  document.documentElement.dataset.brainspaceUrl = state.originalUrl || location.href;
  const loading = pdfjsLib.getDocument({
    data,
    cMapUrl: assetUrl("./vendor/pdfjs/cmaps/"),
    cMapPacked: true,
    standardFontDataUrl: assetUrl("./vendor/pdfjs/standard_fonts/"),
    wasmUrl: assetUrl("./vendor/pdfjs/wasm/")
  });
  state.pdf = await loading.promise;
  const name = title || filenameFromUrl(state.originalUrl) || "PDF";
  titleEl.textContent = name;
  document.title = name;
  await layOut();
  const saved = Number(localStorage.getItem(storageKey()) || "0");
  if (saved > 1) {
    const target = pagesEl.querySelector('.page[data-page="' + saved + '"]');
    if (target) pagesEl.scrollTop = target.offsetTop - 8;
  }
  updatePageLabel();
  window.setTimeout(() => {
    if (!state.hasText) {
      setStatus("Dieses PDF hat keine Textebene. Markieren geht nur bei PDFs mit echtem Text, nicht bei reinen Scans.");
    } else {
      setStatus("");
    }
  }, 700);
}

async function loadFromHandler() {
  const mime = globalThis.chrome?.mimeHandler || globalThis.browser?.mimeHandler;
  if (!mime?.getStreamInfo) return false;
  let info;
  try {
    info = await mime.getStreamInfo();
  } catch {
    return false;
  }
  rememberTab(info.tabId ?? (await currentTabId()));
  const response = await fetch(info.streamUrl);
  const data = await response.arrayBuffer();
  try {
    await openPdf(data, info.originalUrl, filenameFromUrl(info.originalUrl));
  } catch (error) {
    if (mime.abortAndFallbackToNativeHandler) {
      await mime.abortAndFallbackToNativeHandler();
      return true;
    }
    throw error;
  }
  return true;
}

async function loadLocalTestFile() {
  const local = location.protocol === "http:" || location.protocol === "https:";
  const src = new URLSearchParams(location.search).get("src");
  if (!local || !src) return false;
  const absolute = new URL(src, location.href).href;
  const response = await fetch(absolute);
  await openPdf(await response.arrayBuffer(), absolute, filenameFromUrl(absolute));
  return true;
}

function showPicker(message) {
  openWrap.hidden = false;
  pagesEl.replaceChildren();
  const empty = document.createElement("p");
  empty.className = "empty";
  empty.textContent = message;
  pagesEl.append(empty);
  setStatus("");
}

document.querySelector("#zoom-in").addEventListener("click", async () => {
  state.zoom = Math.min(2.5, Math.round((state.zoom + 0.15) * 100) / 100);
  const page = currentPageNumber();
  await layOut();
  const target = pagesEl.querySelector('.page[data-page="' + page + '"]');
  if (target) pagesEl.scrollTop = target.offsetTop - 8;
});

document.querySelector("#zoom-out").addEventListener("click", async () => {
  state.zoom = Math.max(0.7, Math.round((state.zoom - 0.15) * 100) / 100);
  const page = currentPageNumber();
  await layOut();
  const target = pagesEl.querySelector('.page[data-page="' + page + '"]');
  if (target) pagesEl.scrollTop = target.offsetTop - 8;
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  rememberTab(await currentTabId());
  await openPdf(await file.arrayBuffer(), file.name, file.name);
});

let scrollTick = 0;
pagesEl.addEventListener("scroll", () => {
  updatePageLabel();
  window.clearTimeout(scrollTick);
  scrollTick = window.setTimeout(() => {
    undrawFarPages();
    savePlace();
  }, 120);
});

window.addEventListener("resize", () => {
  if (!state.pdf) return;
  window.clearTimeout(scrollTick);
  scrollTick = window.setTimeout(() => layOut(), 160);
});

rememberTab(null);
currentTabId().then(rememberTab);

try {
  const handled = (await loadFromHandler()) || (await loadLocalTestFile());
  if (!handled) {
    showPicker("PDF hier öffnen. In Brave ab Version mit Chromium 151 öffnet sich eine heruntergeladene PDF direkt in diesem Leser.");
  }
} catch (error) {
  showPicker("PDF konnte nicht gelesen werden. " + (error?.message || ""));
}
