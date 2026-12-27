"use strict";

if (!globalThis.__BRAINSPACE_BOOTED__) {
  globalThis.__BRAINSPACE_BOOTED__ = true;
  bootBrainspace();
}

function bootBrainspace() {
  try {
    if (!globalThis.chrome?.runtime?.id) return;
  } catch {
    return;
  }
  if (document.documentElement.dataset.brainspaceBoot === "1") return;
  document.documentElement.dataset.brainspaceBoot = "1";
  const jobs = new Map();
  let lastTrigger = { key: "", at: 0 };
  let host = null;
  let shadow = null;
  let stack = null;

  const STYLES = `
    :host, * { box-sizing: border-box; }
    .stack {
      display: flex;
      flex-direction: column-reverse;
      align-items: flex-end;
      gap: 8px;
      width: 100%;
      font-family: "Segoe UI", system-ui, sans-serif;
      color: #f3efe6;
      direction: ltr;
      text-align: left;
    }
    .job { width: 100%; display: flex; flex-direction: column-reverse; align-items: flex-end; gap: 8px; animation: bs-in .18s ease-out; }
    [hidden] { display: none !important; }
    .pillbar {
      pointer-events: auto;
      display: inline-flex;
      align-items: center;
      max-width: 100%;
      height: 36px;
      padding: 0 4px 0 0;
      border: 1px solid rgba(243, 239, 230, 0.14);
      border-radius: 999px;
      background: #1b1c20;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.38);
    }
    .pill {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      height: 34px;
      margin: 0;
      padding: 0 8px 0 12px;
      border: 0;
      border-radius: 999px;
      background: transparent;
      color: #f3efe6;
      font: 600 13px/1 "Segoe UI", system-ui, sans-serif;
      cursor: pointer;
      user-select: none;
    }
    .pill:focus-visible, .x:focus-visible { outline: 2px solid #e8a54b; outline-offset: 2px; }
    .pill[data-busy="true"] { cursor: default; }
    .label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .x {
      width: 22px;
      height: 22px;
      border: 0;
      border-radius: 99px;
      background: transparent;
      color: #b7b1a6;
      font: 600 14px/1 "Segoe UI", system-ui, sans-serif;
      cursor: pointer;
    }
    .x:hover { background: rgba(243, 239, 230, 0.08); color: #f3efe6; }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 99px;
      background: #8b93a7;
      flex: 0 0 auto;
      box-shadow: 0 0 0 3px rgba(139, 147, 167, 0.16);
    }
    .dot[data-v="WAHR"] { background: #3ecf8e; box-shadow: 0 0 0 3px rgba(62, 207, 142, 0.18); }
    .dot[data-v="IRREFÜHREND"] { background: #e8a54b; box-shadow: 0 0 0 3px rgba(232, 165, 75, 0.18); }
    .dot[data-v="FALSCH"], .dot[data-v="FEHLER"] { background: #f07167; box-shadow: 0 0 0 3px rgba(240, 113, 103, 0.18); }
    .dot[data-v="UNKLAR"] { background: #8b93a7; }
    .dot[data-v="KONTEXT"] { background: #7eb0ff; box-shadow: 0 0 0 3px rgba(126, 176, 255, 0.2); }
    .dot[data-v="WAIT"] { background: #e8a54b; animation: bs-pulse 1.1s ease-in-out infinite; }
    .card {
      pointer-events: auto;
      width: 100%;
      margin: 0;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-height: min(75vh, 620px);
      overflow: auto;
      scrollbar-width: thin;
      scrollbar-color: rgba(243, 239, 230, 0.28) transparent;
      background: #16171b;
      border: 1px solid rgba(243, 239, 230, 0.12);
      border-radius: 16px;
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.42);
    }
    .card[hidden] { display: none !important; }
    .card-head, .ask-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .kicker {
      margin: 0;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #b7b1a6;
      font-weight: 700;
    }
    .verdict {
      margin: 0;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .verdict[data-v="WAHR"] { color: #3ecf8e; }
    .verdict[data-v="IRREFÜHREND"] { color: #e8a54b; }
    .verdict[data-v="FALSCH"], .verdict[data-v="FEHLER"] { color: #f07167; }
    .verdict[data-v="UNKLAR"] { color: #b7b1a6; }
    .verdict[data-v="KONTEXT"] { color: #7eb0ff; }
    .headline { margin: 0; font-size: 16px; line-height: 1.3; font-weight: 600; }
    .quote {
      margin: 0;
      padding-left: 10px;
      border-left: 2px solid rgba(232, 165, 75, 0.85);
      color: #c8c2b6;
      font-size: 12.5px;
      line-height: 1.4;
    }
    .explanation { margin: 0; font-size: 13.5px; line-height: 1.5; color: #f3efe6; white-space: pre-line; }
    .seen { margin: 0; padding: 8px 10px; border-radius: 10px; background: #121317; color: #c8c2b6; font-size: 12.5px; line-height: 1.4; }
    .seen b { color: #f3efe6; }
    .sources, .chat { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
    .sources a,
    .mini-sources a,
    a.source,
    a.source:link,
    a.source:visited,
    a.source:hover,
    a.source:active {
      color: #9ec1ff;
      font-size: 13px;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    .sources a:hover,
    .mini-sources a:hover,
    a.source:hover { text-decoration: underline; }
    .bubble { font-size: 13px; line-height: 1.45; padding: 8px 10px; border-radius: 10px; white-space: pre-line; }
    .bubble.user { background: #2a2c33; align-self: flex-end; }
    .bubble.assistant { background: #121317; border: 1px solid rgba(243, 239, 230, 0.08); }
    .bubble .mini-sources { margin-top: 6px; display: flex; flex-direction: column; gap: 3px; }
    .error { margin: 0; color: #f07167; font-size: 13px; line-height: 1.4; }
    .ask { display: flex; flex-direction: column; gap: 6px; }
    .clip { display: flex; align-items: center; gap: 8px; color: #b7b1a6; font-size: 12px; }
    .clip canvas { max-width: 96px; max-height: 56px; border-radius: 6px; border: 1px solid rgba(243, 239, 230, 0.14); }
    .ask input {
      flex: 1;
      min-width: 0;
      height: 34px;
      border-radius: 9px;
      border: 1px solid rgba(243, 239, 230, 0.14);
      background: #101114;
      color: #f3efe6;
      padding: 0 10px;
      font: 13px/1 "Segoe UI", system-ui, sans-serif;
    }
    .ask button, .ghost {
      height: 34px;
      border-radius: 9px;
      border: 0;
      background: #e8a54b;
      color: #1b1408;
      font: 700 12px/1 "Segoe UI", system-ui, sans-serif;
      padding: 0 10px;
      cursor: pointer;
    }
    .ask button:disabled { opacity: 0.55; cursor: default; }
    .clip .x { height: 22px; padding: 0; background: transparent; color: #b7b1a6; font-size: 14px; }
    .hostline { margin: 0; color: #8d877c; font-size: 11px; }
    .spark {
      position: fixed;
      width: 28px;
      height: 28px;
      margin: 0;
      padding: 0;
      display: grid;
      place-items: center;
      border: 1px solid rgba(243, 239, 230, 0.22);
      border-radius: 999px;
      background: #1b1c20;
      color: #e8a54b;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
      pointer-events: auto;
      cursor: pointer;
      animation: bs-pop .12s ease-out;
    }
    .spark:hover { background: #24262c; border-color: rgba(232, 165, 75, 0.7); }
    .spark svg { width: 14px; height: 14px; fill: currentColor; }
    .spark[hidden] { display: none !important; }
    @keyframes bs-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
    @keyframes bs-pulse { 50% { transform: scale(0.72); opacity: 0.45; } }
    @keyframes bs-pop { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: none; } }
    @media (prefers-reduced-motion: reduce) {
      .job, .dot, .spark { animation: none !important; }
    }
  `;

  function mount() {
    if (host || document.querySelector("brainspace-root")) return;
    const style = document.createElement("style");
    style.setAttribute("data-brainspace", "");
    style.textContent =
      "brainspace-root#bs-host{all:initial !important;position:fixed !important;right:16px !important;bottom:16px !important;z-index:2147483647 !important;width:min(500px,calc(100vw - 32px)) !important;pointer-events:none !important;display:block !important;}" +
      "::highlight(brainspace-checked){background-color:rgba(232,165,75,.28);text-decoration-line:underline;text-decoration-color:rgba(196,132,42,.8);text-decoration-thickness:1.5px;text-underline-offset:2px;}";
    (document.head || document.documentElement).appendChild(style);

    host = document.createElement("brainspace-root");
    host.id = "bs-host";
    shadow = host.attachShadow({ mode: "open" });
    const sheet = document.createElement("style");
    sheet.textContent = STYLES;
    stack = document.createElement("div");
    stack.className = "stack";
    shadow.append(sheet, stack);
    (document.body || document.documentElement).appendChild(host);

    host.addEventListener("mousedown", (event) => event.stopPropagation());
    host.addEventListener("click", (event) => event.stopPropagation());
    window.addEventListener("keydown", onKeydown, true);
    window.addEventListener(
      "contextmenu",
      (event) => {
        menuSpot = { x: event.clientX, y: event.clientY, target: event.composedPath()[0] };
      },
      true
    );
    watchSelection();
  }

  let menuSpot = null;

  let spark = null;
  let sparkEnabled = true;
  let sparkShowTimer = 0;
  let sparkHideTimer = 0;

  function watchSelection() {
    try {
      chrome.storage.local.get("selectionButton", (bag) => {
        if (chrome.runtime.lastError) return;
        sparkEnabled = bag?.selectionButton !== false;
        if (!sparkEnabled) hideSpark();
      });
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local" || !changes.selectionButton) return;
        sparkEnabled = changes.selectionButton.newValue !== false;
        if (!sparkEnabled) hideSpark();
      });
    } catch {
      /* storage is gone after an extension update until the tab reloads */
    }
    document.addEventListener("mouseup", onSelectionEnd, true);
    document.addEventListener("touchend", onSelectionEnd, true);
    document.addEventListener("selectionchange", () => {
      const selection = window.getSelection?.();
      if (!selection || selection.isCollapsed) hideSpark();
    });
    window.addEventListener(
      "pointerdown",
      (event) => {
        if (!event.composedPath().includes(host)) hideSpark();
      },
      true
    );
    window.addEventListener(
      "keydown",
      (event) => {
        if (!event.composedPath().includes(host)) hideSpark();
      },
      true
    );
    window.addEventListener("scroll", onSparkScroll, { capture: true, passive: true });
    window.addEventListener("resize", hideSpark);
  }

  function onSelectionEnd(event) {
    if (!sparkEnabled || !shadow) return;
    if (typeof event.button === "number" && event.button !== 0) return;
    if (event.composedPath().includes(host)) return;
    window.clearTimeout(sparkShowTimer);
    sparkShowTimer = window.setTimeout(showSpark, 150);
  }

  function onSparkScroll(event) {
    if (!spark || spark.hidden) return;
    const target = event.target;
    const anchor = window.getSelection?.()?.anchorNode;
    // Carousels scroll on their own; only a scroll that moves the selection counts.
    if (target === document || target === document.documentElement || target === document.body || (anchor && target?.contains?.(anchor))) {
      hideSpark();
    }
  }

  function showSpark() {
    if (!sparkEnabled || !shadow) return;
    const selection = window.getSelection?.();
    if (!selection || selection.isCollapsed || !selection.rangeCount || !selection.toString().trim()) {
      hideSpark();
      return;
    }
    if (inEditable(selection)) {
      hideSpark();
      return;
    }
    const rect = selectionEndRect(selection.getRangeAt(0));
    if (!rect) {
      hideSpark();
      return;
    }
    if (!spark) spark = buildSpark();
    const size = 28;
    const gap = 6;
    const { width, height } = viewportSize();
    const left = Math.min(Math.max(8, rect.right + gap), width - size - 8);
    let top = rect.bottom + gap;
    if (top + size > height - 8) top = rect.top - size - gap;
    top = Math.min(Math.max(8, top), height - size - 8);
    spark.style.left = left + "px";
    spark.style.top = top + "px";
    spark.hidden = false;
    armSparkHide();
  }

  function hideSpark() {
    window.clearTimeout(sparkShowTimer);
    window.clearTimeout(sparkHideTimer);
    if (spark) spark.hidden = true;
  }

  function armSparkHide() {
    window.clearTimeout(sparkHideTimer);
    sparkHideTimer = window.setTimeout(hideSpark, 4000);
  }

  function inEditable(selection) {
    const active = document.activeElement;
    if (active && (/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.isContentEditable)) return true;
    let node = selection.anchorNode;
    if (node?.nodeType === Node.TEXT_NODE) node = node.parentElement;
    return Boolean(node?.isContentEditable || node?.closest?.("input, textarea"));
  }

  function selectionEndRect(range) {
    const rects = [...range.getClientRects()].filter((rect) => rect.width > 0 || rect.height > 0);
    const rect = rects.at(-1) || range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return null;
    if (rect.bottom < 0 || rect.top > viewportSize().height) return null;
    return rect;
  }

  function viewportSize() {
    // In quirks mode documentElement reports the whole document, not the window.
    const root = document.documentElement;
    return {
      width: Math.min(root.clientWidth || window.innerWidth, window.innerWidth),
      height: Math.min(root.clientHeight || window.innerHeight, window.innerHeight)
    };
  }

  function buildSpark() {
    const button = el("button", "spark");
    button.type = "button";
    button.hidden = true;
    button.title = "Mit Brainspace verstehen (Alt+F)";
    button.setAttribute("aria-label", "Mit Brainspace verstehen (Alt+F)");
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", "M8 1.5 9.6 6.4 14.5 8 9.6 9.6 8 14.5 6.4 9.6 1.5 8 6.4 6.4Z");
    svg.append(path);
    button.append(svg);
    // Without preventDefault the click would clear the selection before start() reads it.
    const keepSelection = (event) => {
      event.preventDefault();
      event.stopPropagation();
    };
    button.addEventListener("pointerdown", keepSelection);
    button.addEventListener("mousedown", keepSelection);
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      hideSpark();
      start("auto", "");
    });
    button.addEventListener("mouseenter", () => window.clearTimeout(sparkHideTimer));
    button.addEventListener("mouseleave", armSparkHide);
    shadow.append(button);
    return button;
  }

  function onKeydown(event) {
    if (!host || event.composedPath().includes(host)) return;
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return;
    if (event.code !== "KeyF") return;
    event.preventDefault();
    event.stopPropagation();
    start("auto", "");
  }

  function uid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    return "bs-" + Date.now().toString(36) + "-" + Math.random().toString(16).slice(2);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  async function readSelection(fallbackText) {
    const active = document.activeElement;
    if (active && host && !host.contains(active)) {
      const tag = active.tagName;
      const type = active.getAttribute?.("type") || "text";
      if (tag === "TEXTAREA" || (tag === "INPUT" && /^(text|search|url)$/i.test(type))) {
        const start = active.selectionStart;
        const end = active.selectionEnd;
        if (start != null && end != null && end > start) {
          const selectedText = active.value.slice(start, end).trim();
          const context = active.value.slice(Math.max(0, end - 28000), end).trim();
          return pack(selectedText, context);
        }
      }
    }
    const selection = window.getSelection?.();
    const selectedText = selection ? selection.toString().replace(/\s+/g, " ").trim() : "";
    if (selectedText) {
      let context = "";
      if (typeof globalThis.brainspaceReadContext === "function") {
        try {
          context = await globalThis.brainspaceReadContext(selectedText);
        } catch {
          context = "";
        }
      }
      const data = pack(selectedText, context || pageTextThroughSelection(selection) || contextAround(selection, selectedText));
      Object.assign(data, await mediaIn(selection));
      return data;
    }
    const fallback = String(fallbackText || "").replace(/\s+/g, " ").trim();
    if (fallback) return pack(fallback, fallback);
    return null;
  }

  function pack(selectedText, context) {
    return {
      selectedText: selectedText.slice(0, 4000),
      context: (context || selectedText).slice(-28000),
      pageTitle: document.title || "",
      pageUrl: document.documentElement.dataset.brainspaceUrl || location.href,
      book: typeof globalThis.brainspaceReadContext === "function" || /\/viewer\.html$/i.test(location.pathname)
    };
  }

  // The browser often leaves pictures out of the blue selection, but they still sit between its two ends.
  async function mediaIn(selection) {
    const media = { images: [], videos: [], captions: "", xPost: "" };
    let video = null;
    try {
      if (isPdfReader() || !selection?.rangeCount) return media;
      const range = selection.getRangeAt(0);
      const root = range.commonAncestorContainer;
      if (!root.querySelectorAll) return media;
      for (const node of root.querySelectorAll("img, video, iframe")) {
        if (media.images.length >= 2) break;
        if (!range.intersectsNode(node)) continue;
        const box = node.getBoundingClientRect();
        // Avatars, emoji and icons are not what the reader means.
        if (box.width < 120 || box.height < 80) continue;
        if (node.tagName === "VIDEO" && !video) video = node;
        const embed = node.tagName === "IFRAME" ? youtubeOf(node) : null;
        if (embed) media.videos.push({ url: embed.url, title: embed.title });
        const image = node.tagName === "IFRAME" ? embed?.image : pictureOf(node);
        if (image && !media.images.some((item) => item.url === image.url)) media.images.push(image);
      }
      if (video) {
        media.xPost = xPostOf(video);
        media.captions = await captionsOf(video);
      }
    } catch {
      /* Ohne Medien läuft die Prüfung mit dem Text weiter. */
    }
    return media;
  }

  function youtubeOf(frame) {
    const id = /^https:\/\/(?:www\.)?youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})(?:$|[?&/#])/.exec(frame.src || "")?.[1];
    if (!id) return null;
    const title = String(frame.title || "").trim();
    return {
      url: "https://www.youtube.com/watch?v=" + id,
      title: /^youtube video player$/i.test(title) ? "" : title,
      image: { url: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg", kind: "poster" }
    };
  }

  function xPostOf(video) {
    if (!/(^|\.)(x|twitter)\.com$/i.test(location.hostname)) return "";
    const link = video.closest("article")?.querySelector('a[href*="/status/"] time')?.closest("a");
    const post = /\/(\w{1,20})\/status\/(\d+)/.exec(link?.href || location.href);
    return post ? "https://x.com/" + post[1] + "/status/" + post[2] : "";
  }

  // Subtitles are the only way to know what is said: Grok gets no sound from here.
  async function captionsOf(video) {
    const tracks = [...(video.textTracks || [])].filter((track) => /^(captions|subtitles)$/.test(track.kind));
    if (!tracks.length) return "";
    const language = (document.documentElement.lang || "de").slice(0, 2).toLowerCase();
    const track =
      tracks.find((item) => item.mode === "showing") ||
      tracks.find((item) => item.language?.toLowerCase().startsWith(language)) ||
      tracks[0];
    const before = track.mode;
    // A disabled track has no cues; "hidden" loads them without showing anything.
    if (before === "disabled") track.mode = "hidden";
    for (let i = 0; i < 12 && !track.cues?.length; i++) await new Promise((resolve) => window.setTimeout(resolve, 100));
    const lines = [];
    let here = 0;
    for (const cue of track.cues || []) {
      const line = String(cue.text || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
      if (!line || line === lines.at(-1)) continue;
      if (cue.startTime <= video.currentTime) here += line.length + 1;
      lines.push(line);
    }
    if (before === "disabled") track.mode = "disabled";
    const text = lines.join(" ");
    if (text.length <= 6000) return text;
    const from = Math.min(Math.max(0, here - 3500), text.length - 6000);
    return text.slice(from, from + 6000);
  }

  function pictureOf(node) {
    if (node.tagName === "VIDEO") {
      const poster = usableImageUrl(node.poster) ? { url: node.poster, kind: "poster" } : null;
      // An unstarted video usually shows its poster, and its first frame is often black.
      if (poster && node.currentTime === 0) return poster;
      const url = node.readyState >= 2 ? snapshot(node, node.videoWidth, node.videoHeight) : "";
      return url ? { url, kind: "frame" } : poster;
    }
    const source = node.currentSrc || node.src || "";
    if (usableImageUrl(source)) return { url: sharperUrl(source), kind: "image" };
    const url = snapshot(node, node.naturalWidth, node.naturalHeight);
    return url ? { url, kind: "image" } : null;
  }

  function usableImageUrl(url) {
    return /^https:\/\//i.test(url || "") && !/\.(gif|svg|avif)(?:$|[?#])/i.test(url);
  }

  function sharperUrl(url) {
    // X shows a small version in the timeline; text in screenshots needs the large one.
    if (!/^https:\/\/pbs\.twimg\.com\/media\//i.test(url)) return url;
    return url.replace(/([?&]name=)[^&]+/i, "$1large");
  }

  function snapshot(node, width, height, max = 1280) {
    if (!width || !height) return "";
    try {
      const scale = Math.min(1, max / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const pen = canvas.getContext("2d");
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(node, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/jpeg", 0.82);
    } catch {
      /* Fremde Medien sperren das Auslesen. */
      return "";
    }
  }

  function findPicture(url) {
    const same = (node) => node?.tagName === "IMG" && (node.currentSrc === url || node.src === url);
    if (menuSpot) {
      if (same(menuSpot.target)) return menuSpot.target;
      const under = document.elementsFromPoint(menuSpot.x, menuSpot.y).find(same);
      if (under) return under;
    }
    return [...document.images].find(same) || null;
  }

  function readPicture(url) {
    const node = findPicture(url);
    // The clicked address wins: currentSrc can still be the old picture while the page swaps it.
    const image = usableImageUrl(url) ? { url: sharperUrl(url), kind: "image" } : node ? pictureOf(node) : null;
    if (!image) return null;
    const alt = String(node?.alt || "").replace(/\s+/g, " ").trim();
    const named = alt.length > 3 && !/^(image|bild|photo|foto|picture)$/i.test(alt);
    const label = named ? "Bild: " + clip(alt, 300) : "Bild auf der Seite" + (document.title ? ": " + clip(document.title, 200) : "");
    const caption = node?.closest("figure")?.querySelector("figcaption")?.textContent.replace(/\s+/g, " ").trim() || "";
    let context = "";
    if (node?.parentNode) {
      context = pageTextThrough(node.parentNode, [...node.parentNode.childNodes].indexOf(node) + 1);
    }
    if (caption && !context.endsWith(caption)) context += "\n\nBildunterschrift: " + caption;
    const data = pack(label, context.trim());
    data.images = [image];
    data.picture = true;
    return data;
  }

  function pageTextThroughSelection(selection) {
    if (!selection?.rangeCount) return "";
    const range = selection.getRangeAt(0);
    return pageTextThrough(range.endContainer, range.endOffset);
  }

  function pageTextThrough(container, offset) {
    try {
      if (!document.body) return "";
      const before = document.createRange();
      before.selectNodeContents(document.body);
      before.setEnd(container, offset);
      const box = document.createElement("div");
      box.append(before.cloneContents());
      box.querySelectorAll("script, style, noscript, svg, brainspace-root, #bs-host").forEach((node) => node.remove());
      return box.textContent.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
    } catch {
      return "";
    }
  }

  function contextAround(selection, selectedText) {
    try {
      if (!selection.rangeCount) return selectedText;
      let node = selection.getRangeAt(0).commonAncestorContainer;
      if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const pdfPage = node?.closest?.(".textLayer, .page");
      if (pdfPage) {
        const pages = [...document.querySelectorAll("#pages .page")];
        const page = pdfPage.classList.contains("page") ? pdfPage : pdfPage.closest(".page");
        const index = Math.max(0, pages.indexOf(page));
        const nearby = pages
          .slice(Math.max(0, index - 4), index + 1)
          .map((item) => item.querySelector(".textLayer")?.innerText || "")
          .join("\n")
          .replace(/\s+\n/g, "\n")
          .trim();
        const probe = selectedText.slice(0, 80);
        const at = probe ? nearby.indexOf(probe) : -1;
        if (at >= 0) return nearby.slice(Math.max(0, at - 8000), at + selectedText.length).trim();
        return (nearby || selectedText).slice(-8000);
      }
      const block = node?.closest?.("p, li, blockquote, dd, h1, h2, h3, h4, h5, h6, td, th, figcaption");
      let text = (block?.innerText || "").replace(/\s+\n/g, "\n").trim();
      if (!text || text.length > 3500) {
        const parentText = (node?.parentElement?.innerText || selectedText).trim();
        const probe = selectedText.slice(0, 80);
        const index = probe ? parentText.indexOf(probe) : -1;
        text =
          index >= 0
            ? parentText.slice(Math.max(0, index - 500), index + selectedText.length + 500).trim()
            : selectedText;
      }
      return text || selectedText;
    } catch {
      return selectedText;
    }
  }

  let reading = false;

  async function start(mode, fallbackText, imageUrl) {
    if (reading) return;
    reading = true;
    mount();
    let data = null;
    try {
      data = imageUrl ? readPicture(imageUrl) : await readSelection(fallbackText);
    } finally {
      reading = false;
    }
    if (!data || data.selectedText.length < 1) {
      showToast(imageUrl ? "Bild nicht lesbar" : "Erst Text markieren");
      return;
    }
    const now = Date.now();
    const key = mode + ":" + data.selectedText.slice(0, 180) + (imageUrl || "");
    if (lastTrigger.key === key && now - lastTrigger.at < 700) return;
    lastTrigger = { key, at: now };

    const id = uid();
    const job = {
      id,
      mode,
      phase: "loading",
      open: false,
      busy: false,
      data,
      verdict: "WAIT",
      waitLabel: data.picture ? "Grok liest Bild…" : data.xPost || data.captions ? "Grok liest Text + Video…" : data.images?.length ? "Grok liest Text + Bild…" : "Grok liest…",
      headline: "",
      explanation: "",
      sources: [],
      messages: [],
      error: "",
      timer: 0
    };
    jobs.set(id, job);
    paint(job);
    job.timer = window.setTimeout(() => {
      const current = jobs.get(id);
      if (current?.phase === "loading") {
        failJob(id, "Zeitüberschreitung. Schau ins Sidepanel, falls die Antwort noch ankommt.");
      }
    }, 300000);

    sendRuntime({ type: "RUN", id, mode, payload: data, tabId: globalThis.__BRAINSPACE_TAB_ID__ }, (message) => {
      failJob(id, reloadHint(message));
    });
    trimStack();
  }

  function showToast(text) {
    mount();
    const id = uid();
    const job = { id, mode: "factcheck", phase: "toast", open: false, data: null, verdict: "UNKLAR", error: "", messages: [] };
    jobs.set(id, job);
    const node = ensure(job);
    node.querySelector(".label").textContent = text;
    node.querySelector(".dot").dataset.v = "UNKLAR";
    node.querySelector(".pill").dataset.busy = "true";
    window.setTimeout(() => dismiss(id), 2400);
    trimStack();
  }

  function ensure(job) {
    let node = shadow.getElementById(job.id);
    if (node) return node;
    node = el("article", "job");
    node.id = job.id;
    const bar = el("div", "pillbar");
    const pill = el("button", "pill");
    pill.type = "button";
    pill.setAttribute("aria-expanded", "false");
    const dot = el("span", "dot");
    const label = el("span", "label");
    const close = el("button", "x", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Ausblenden");
    pill.append(dot, label);
    bar.append(pill, close);

    const card = el("section", "card");
    card.hidden = true;
    const head = el("div", "card-head");
    const kicker = el("p", "kicker");
    const cardClose = el("button", "x", "×");
    cardClose.type = "button";
    cardClose.setAttribute("aria-label", "Karte schließen");
    head.append(kicker, cardClose);
    const verdict = el("p", "verdict");
    const headline = el("h2", "headline");
    const quote = el("blockquote", "quote");
    const hostline = el("p", "hostline");
    const seen = el("p", "seen");
    const explanation = el("p", "explanation");
    const sources = el("ul", "sources");
    const chat = el("div", "chat");
    const error = el("p", "error");
    error.hidden = true;
    const form = el("form", "ask");
    const row = el("div", "ask-row");
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 500;
    input.placeholder = "Rückfrage stellen oder Bild einfügen…";
    input.setAttribute("aria-label", "Rückfrage zu dieser Stelle");
    const send = el("button", "", "Senden");
    send.type = "submit";
    row.append(input, send);
    const clipRow = el("div", "clip");
    clipRow.hidden = true;
    form.append(clipRow, row);
    input.addEventListener("paste", (event) => pastePicture(event, job, clipRow));
    card.append(head, verdict, headline, quote, hostline, seen, explanation, sources, chat, error, form);
    node.append(bar, card);
    stack.prepend(node);

    pill.addEventListener("mousedown", (event) => {
      if (event.target === close) return;
      event.preventDefault();
    });
    close.addEventListener("click", (event) => {
      event.stopPropagation();
      dismiss(job.id);
    });
    cardClose.addEventListener("click", () => {
      job.open = false;
      paint(job);
    });
    pill.addEventListener("click", (event) => {
      if (event.target === close) return;
      if (job.phase === "loading" || job.phase === "toast") return;
      job.open = !job.open;
      if (job.open) closeOthers(job);
      paint(job);
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitFollowup(job, input);
    });
    return node;
  }

  function closeOthers(job) {
    for (const other of jobs.values()) {
      if (other === job || !other.open) continue;
      other.open = false;
      // paint() would bring back a pill that was already dismissed.
      if (!other.dismissed && shadow.getElementById(other.id)) paint(other);
    }
  }

  function paint(job) {
    const node = ensure(job);
    const pill = node.querySelector(".pill");
    const dot = node.querySelector(".dot");
    const label = node.querySelector(".label");
    const card = node.querySelector(".card");
    const loadingLabel = job.waitLabel || "Grok liest…";
    dot.dataset.v = job.phase === "loading" ? "WAIT" : job.verdict || "UNKLAR";
    if (job.phase === "loading") label.textContent = loadingLabel;
    else if (job.phase === "error") label.textContent = "FEHLER – ansehen";
    else if (job.phase === "toast") label.textContent = label.textContent || "Hinweis";
    else label.textContent = (job.verdict || "ERGEBNIS") + " – ansehen";
    pill.dataset.busy = job.phase === "loading" || job.phase === "toast" ? "true" : "false";
    pill.setAttribute("aria-expanded", job.open ? "true" : "false");
    pill.title = job.headline || label.textContent;
    card.hidden = !job.open;
    if (!job.open) return;

    node.querySelector(".kicker").textContent =
      job.mode === "explain" || job.verdict === "KONTEXT" ? "Brainspace · Kontext" : "Brainspace · Faktencheck";
    const verdict = node.querySelector(".verdict");
    verdict.dataset.v = job.verdict || "FEHLER";
    verdict.textContent = job.phase === "error" ? "FEHLER" : job.verdict || "";
    node.querySelector(".headline").textContent = job.headline || (job.phase === "error" ? "Prüfung fehlgeschlagen" : "");
    const quote = job.data?.selectedText || "";
    const quoteEl = node.querySelector(".quote");
    quoteEl.textContent = quote ? "„" + clip(quote, 180) + "“" : "";
    quoteEl.hidden = !quote;
    const hostEl = node.querySelector(".hostline");
    hostEl.textContent = hostname(job.data?.pageUrl);
    hostEl.hidden = !hostEl.textContent;
    const seenEl = node.querySelector(".seen");
    seenEl.replaceChildren(el("b", "", job.videoWatched ? "Im Video: " : "Im Bild: "), job.seen || "");
    seenEl.hidden = !job.seen;
    const explanationEl = node.querySelector(".explanation");
    explanationEl.textContent = job.explanation || "";
    explanationEl.hidden = !job.explanation;
    const error = node.querySelector(".error");
    error.hidden = !job.error;
    error.textContent = job.error || "";
    fillSources(node.querySelector(".sources"), job.sources);
    const form = node.querySelector(".ask");
    form.hidden = job.phase !== "done";
    form.querySelector("button").disabled = !!job.busy;
    form.querySelector("input").disabled = !!job.busy;
  }

  function fillSources(list, sources) {
    list.replaceChildren();
    for (const source of sources || []) {
      if (!source?.url || !/^https?:\/\//i.test(source.url)) continue;
      const item = el("li");
      const link = el("a", "source", source.title || source.url);
      link.href = source.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      item.append(link);
      list.append(item);
    }
  }

  function appendBubble(job, message) {
    const node = shadow.getElementById(job.id);
    if (!node || !message) return;
    const chat = node.querySelector(".chat");
    const bubble = el("div", "bubble " + (message.role === "user" ? "user" : "assistant"));
    bubble.append(document.createTextNode(message.content || ""));
    if (message.role === "assistant" && message.sources?.length) {
      const links = el("div", "mini-sources");
      for (const source of message.sources) {
        if (!source?.url || !/^https?:\/\//i.test(source.url)) continue;
        const link = el("a", "source", source.title || source.url);
        link.href = source.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        links.append(link);
      }
      if (links.childNodes.length) bubble.append(links);
    }
    chat.append(bubble);
  }

  async function pastePicture(event, job, clipRow) {
    const items = [...(event.clipboardData?.items || [])];
    const file = items.find((item) => item.kind === "file" && /^image\//.test(item.type))?.getAsFile();
    // Word and Excel put a picture next to copied text; there the text is meant.
    if (!file || event.clipboardData.getData("text/plain").trim()) return;
    event.preventDefault();
    event.stopPropagation();
    try {
      const bitmap = await createImageBitmap(file);
      const url = snapshot(bitmap, bitmap.width, bitmap.height, 1800);
      if (!url) throw new Error("leer");
      // A canvas, because some pages forbid data: images in their own rules.
      const preview = document.createElement("canvas");
      const scale = Math.min(1, 192 / bitmap.width, 112 / bitmap.height);
      preview.width = Math.max(1, Math.round(bitmap.width * scale));
      preview.height = Math.max(1, Math.round(bitmap.height * scale));
      preview.getContext("2d").drawImage(bitmap, 0, 0, preview.width, preview.height);
      bitmap.close();
      const remove = el("button", "x", "×");
      remove.type = "button";
      remove.setAttribute("aria-label", "Bild entfernen");
      remove.addEventListener("click", () => clearPicture(job, clipRow));
      job.pasted = url;
      clipRow.replaceChildren(preview, el("span", "", "Bild geht mit der Rückfrage mit"), remove);
      clipRow.hidden = false;
    } catch {
      clearPicture(job, clipRow);
      job.error = "Dieses Bild ließ sich nicht einfügen.";
      paint(job);
    }
  }

  function clearPicture(job, clipRow) {
    job.pasted = "";
    clipRow.replaceChildren();
    clipRow.hidden = true;
  }

  function submitFollowup(job, input) {
    const image = job.pasted || "";
    const question = input.value.trim() || (image ? "Was zeigt dieses Bild, und was bedeutet es für die Stelle?" : "");
    if (question.length < 2 || job.busy || job.phase !== "done") return;
    job.busy = true;
    job.error = "";
    job.messages.push({ role: "user", content: question });
    appendBubble(job, { role: "user", content: question + (image ? "\n(mit Bild)" : "") });
    input.value = "";
    clearPicture(job, input.form.querySelector(".clip"));
    paint(job);
    sendRuntime({ type: "FOLLOWUP", id: job.id, question, image, tabId: globalThis.__BRAINSPACE_TAB_ID__ }, (message) => {
      job.busy = false;
      job.error = /invalidated/i.test(message)
        ? "Seite neu laden – die Extension wurde aktualisiert."
        : "Rückfrage konnte nicht gesendet werden.";
      paint(job);
    });
  }

  let markTimer = 0;
  let markRun = 0;

  function pageKey() {
    return document.documentElement.dataset.brainspaceUrl || location.href;
  }

  function samePage(stored, current) {
    if (!stored || !current) return false;
    if (stored === current) return true;
    try {
      const left = new URL(stored);
      const right = new URL(current);
      left.hash = "";
      right.hash = "";
      return left.href === right.href;
    } catch {
      return false;
    }
  }

  function isPdfReader() {
    return /\/viewer\.html$/i.test(location.pathname);
  }

  function checkedRoots() {
    if (isPdfReader()) return [...document.querySelectorAll("#pages .textLayer")];
    return document.body ? [document.body] : [];
  }

  function collectIndex(roots) {
    const nodes = [];
    let text = "";
    for (const root of roots) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent || !node.nodeValue) return NodeFilter.FILTER_REJECT;
          if (parent.closest("script, style, noscript, svg, textarea, brainspace-root, #bs-host")) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      let node = walker.nextNode();
      while (node) {
        const start = text.length;
        text += node.nodeValue;
        nodes.push({ node, start, end: text.length });
        node = walker.nextNode();
      }
      if (text && !/\s$/.test(text)) text += "\n";
    }
    return { text, nodes };
  }

  function foldWithMap(text) {
    let folded = "";
    const map = [];
    let pendingSpace = false;
    let pendingAt = -1;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === "\u00ad") continue;
      if (ch === "\u00a0" || /\s/.test(ch)) {
        if (folded.length) {
          pendingSpace = true;
          if (pendingAt < 0) pendingAt = i;
        }
        continue;
      }
      folded += pendingSpace ? " " + ch : ch;
      if (pendingSpace) map.push(pendingAt);
      map.push(i);
      pendingSpace = false;
      pendingAt = -1;
    }
    return { folded, map };
  }

  function compactWithMap(text) {
    let compact = "";
    const map = [];
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === "\u00ad" || ch === "\u00a0" || /\s/.test(ch)) continue;
      compact += ch;
      map.push(i);
    }
    return { compact, map };
  }

  function allIndexes(hay, needle) {
    const hits = [];
    if (!needle || needle.length > hay.length) return hits;
    let from = 0;
    while (from <= hay.length - needle.length) {
      const at = hay.indexOf(needle, from);
      if (at < 0) break;
      hits.push(at);
      from = at + Math.max(1, needle.length);
    }
    return hits;
  }

  function rawEnd(text, start) {
    let end = start + 1;
    while (end < text.length && text[end] === "\u00ad") end += 1;
    return end;
  }

  function locate(nodes, index, isEnd) {
    if (!nodes.length) return null;
    if (index <= 0) return { node: nodes[0].node, offset: 0 };
    for (const item of nodes) {
      if (index < item.end || (isEnd && index === item.end)) {
        return { node: item.node, offset: Math.max(0, Math.min(item.node.nodeValue.length, index - item.start)) };
      }
    }
    const last = nodes[nodes.length - 1];
    return { node: last.node, offset: last.node.nodeValue.length };
  }

  function rangeFrom(nodes, start, end) {
    const from = locate(nodes, start, false);
    const to = locate(nodes, end, true);
    if (!from || !to || end <= start) return null;
    try {
      const range = document.createRange();
      range.setStart(from.node, from.offset);
      range.setEnd(to.node, to.offset);
      return range.collapsed ? null : range;
    } catch {
      return null;
    }
  }

  function overlapScore(left, right) {
    const n = Math.min(left.length, right.length);
    let score = 0;
    while (score < n && left[left.length - 1 - score] === right[right.length - 1 - score]) score += 1;
    return score;
  }

  function pickHit(hay, hits, needle, context) {
    if (hits.length === 1) return hits[0];
    const ctx = foldWithMap(context || "").folded;
    const spots = allIndexes(ctx, needle);
    let best = hits[0];
    let bestScore = -1;
    for (const at of hits) {
      const before = hay.slice(Math.max(0, at - 140), at);
      const after = hay.slice(at + needle.length, at + needle.length + 90);
      let score = 0;
      if (!spots.length) score = 0;
      for (const spot of spots) {
        const ctxBefore = ctx.slice(Math.max(0, spot - 140), spot);
        const ctxAfter = ctx.slice(spot + needle.length, spot + needle.length + 90);
        const here =
          overlapScore(before, ctxBefore) +
          overlapScore([...after].reverse().join(""), [...ctxAfter].reverse().join(""));
        if (here > score) score = here;
      }
      if (score > bestScore) {
        bestScore = score;
        best = at;
      }
    }
    return best;
  }

  function letterAt(text, index) {
    const ch = text[index];
    return Boolean(ch && /[\p{L}\p{N}]/u.test(ch));
  }

  function findCheckedRange(index, selected, context) {
    const needle = foldWithMap(selected).folded;
    if (!needle) return null;
    const folded = foldWithMap(index.text);
    const hits = allIndexes(folded.folded, needle);
    if (hits.length) {
      const at = pickHit(folded.folded, hits, needle, context);
      const start = folded.map[at];
      const last = folded.map[at + needle.length - 1];
      return rangeFrom(index.nodes, start, rawEnd(index.text, last));
    }
    const compactNeedle = compactWithMap(selected).compact;
    if (compactNeedle.length < 2) return null;
    const compact = compactWithMap(index.text);
    const compactHits = allIndexes(compact.compact, compactNeedle).filter((at) => {
      const start = compact.map[at];
      const end = rawEnd(index.text, compact.map[at + compactNeedle.length - 1]);
      return !letterAt(index.text, start - 1) && !letterAt(index.text, end);
    });
    if (!compactHits.length) return null;
    const compactContext = compactWithMap(context || "").compact;
    const at = pickHit(compact.compact, compactHits, compactNeedle, compactContext);
    const start = compact.map[at];
    const end = rawEnd(index.text, compact.map[at + compactNeedle.length - 1]);
    return rangeFrom(index.nodes, start, end);
  }

  function clearCheckedMarks() {
    try {
      CSS.highlights?.delete("brainspace-checked");
    } catch {
      /* Highlight-API fehlt */
    }
  }

  function paintCheckedMarks(entries) {
    if (!globalThis.CSS?.highlights || typeof Highlight !== "function") return;
    const roots = checkedRoots();
    if (!roots.length) {
      clearCheckedMarks();
      return;
    }
    const index = collectIndex(roots);
    const key = pageKey();
    const ranges = [];
    const seen = new Set();
    for (const entry of entries) {
      if (!entry || entry.picture || entry.status !== "done" || !samePage(entry.pageUrl, key)) continue;
      const selected = String(entry.selectedText || "").trim();
      if (!selected || seen.has(entry.id)) continue;
      seen.add(entry.id);
      const range = findCheckedRange(index, selected, entry.context || "");
      if (range) ranges.push(range);
    }
    if (!ranges.length) clearCheckedMarks();
    else CSS.highlights.set("brainspace-checked", new Highlight(...ranges));
  }

  function scheduleCheckedMarks() {
    window.clearTimeout(markTimer);
    markTimer = window.setTimeout(refreshCheckedMarks, 90);
  }

  async function refreshCheckedMarks() {
    const run = ++markRun;
    if (!extensionAlive()) {
      clearCheckedMarks();
      return;
    }
    if (!globalThis.chrome?.storage?.local) return;
    try {
      const bag = await chrome.storage.local.get("entries");
      if (run !== markRun) return;
      paintCheckedMarks(Array.isArray(bag.entries) ? bag.entries : []);
    } catch {
      if (run === markRun) clearCheckedMarks();
    }
  }

  function watchCheckedMarks() {
    const root = document.body || document.documentElement;
    if (!root) return;
    const observer = new MutationObserver((records) => {
      const ours = records.every((record) => {
        const node = record.target.nodeType === Node.TEXT_NODE ? record.target.parentElement : record.target;
        return Boolean(node?.closest?.("brainspace-root, #bs-host"));
      });
      if (!ours) scheduleCheckedMarks();
    });
    observer.observe(root, { childList: true, subtree: true });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-brainspace-url"]
    });
    if (globalThis.chrome?.storage?.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes.entries) scheduleCheckedMarks();
      });
    }
    scheduleCheckedMarks();
  }

  function applyResult(entry) {
    const job = jobs.get(entry.id);
    if (!job || job.dismissed) return;
    window.clearTimeout(job.timer);
    job.phase = "done";
    if (entry.mode === "explain" || entry.mode === "factcheck" || entry.mode === "auto") job.mode = entry.mode;
    job.verdict = entry.verdict || "UNKLAR";
    job.headline = entry.headline || "";
    job.explanation = entry.explanation || "";
    job.seen = entry.seen || "";
    job.videoWatched = Boolean(entry.videoWatched);
    job.sources = entry.sources || [];
    job.error = "";
    paint(job);
  }

  function failJob(id, message) {
    const job = jobs.get(id);
    if (!job || job.dismissed || job.phase === "toast") return;
    window.clearTimeout(job.timer);
    if (job.busy && job.phase === "done") {
      job.busy = false;
      job.error = message;
      paint(job);
      return;
    }
    job.phase = "error";
    job.verdict = "FEHLER";
    job.headline = "Prüfung fehlgeschlagen";
    job.explanation = "";
    job.error = message;
    paint(job);
  }

  function dismiss(id) {
    const job = jobs.get(id);
    if (job) {
      job.dismissed = true;
      window.clearTimeout(job.timer);
    }
    shadow?.getElementById(id)?.remove();
  }

  function trimStack() {
    while (stack && stack.children.length > 5) {
      const oldest = stack.lastElementChild;
      const card = oldest.querySelector(".card");
      if (card && !card.hidden) break;
      const id = oldest.id;
      oldest.remove();
      const job = jobs.get(id);
      if (job) job.dismissed = true;
    }
  }

  function hostname(url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "file:") {
        return decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "PDF");
      }
      return parsed.hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }

  function clip(text, max) {
    const value = String(text || "").trim();
    if (value.length <= max) return value;
    return value.slice(0, max - 1).trimEnd() + "…";
  }

  function forThisTab(msg) {
    if (msg.tabId == null) return true;
    return globalThis.__BRAINSPACE_TAB_ID__ === msg.tabId;
  }

  function extensionAlive() {
    try {
      return Boolean(chrome.runtime?.id);
    } catch {
      return false;
    }
  }

  function sendRuntime(message, onError) {
    if (!extensionAlive()) {
      onError("Extension context invalidated.");
      return;
    }
    try {
      chrome.runtime.sendMessage(message, () => {
        const err = chrome.runtime.lastError;
        if (err) onError(err.message || "");
      });
    } catch (error) {
      onError(error?.message || "Extension context invalidated.");
    }
  }

  function reloadHint(message) {
    return /invalidated/i.test(message)
      ? "Seite neu laden – die Extension wurde aktualisiert."
      : "Brainspace erreicht diese Seite nicht. Tab neu laden.";
  }

  if (extensionAlive()) chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== "object") return;
    if (!forThisTab(msg)) return;
    if (msg.type === "TRIGGER") {
      start("auto", msg.selectionText || "", msg.imageUrl || "");
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "PROGRESS" && msg.id) {
      const job = jobs.get(msg.id);
      if (job && job.phase === "loading" && msg.label) {
        job.waitLabel = String(msg.label);
        paint(job);
      }
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "RESULT" && msg.entry?.id) {
      applyResult(msg.entry);
      scheduleCheckedMarks();
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "FOLLOWUP_OK") {
      const job = jobs.get(msg.id);
      if (!job || job.dismissed) {
        sendResponse({ ok: true });
        return;
      }
      job.busy = false;
      job.error = "";
      const assistant = msg.assistant;
      const last = job.messages[job.messages.length - 1];
      const duplicate =
        assistant &&
        last?.role === "assistant" &&
        last.content === assistant.content &&
        last.createdAt === assistant.createdAt;
      if (assistant && !duplicate) {
        job.messages.push(assistant);
        appendBubble(job, assistant);
      }
      paint(job);
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === "FAILED") {
      failJob(msg.id, msg.error || "Unbekannter Fehler.");
      sendResponse({ ok: true });
    }
  });

  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, { once: true });
  if (document.body) watchCheckedMarks();
  else document.addEventListener("DOMContentLoaded", watchCheckedMarks, { once: true });
}
