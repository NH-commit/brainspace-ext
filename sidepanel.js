"use strict";

const DEFAULT_MODEL = "grok-4-fast";

const apiKeyInput = document.querySelector("#apiKey");
const modelInput = document.querySelector("#model");
const effortSelect = document.querySelector("#effort");
const keyStatus = document.querySelector("#key-status");
const actionStatus = document.querySelector("#action-status");
const count = document.querySelector("#count");
const list = document.querySelector("#list");
const copyButton = document.querySelector("#copy");
const clearButton = document.querySelector("#clear");
const pdfHandler = document.querySelector("#pdf-handler");
const openPdfButton = document.querySelector("#open-pdf");
const selectionButton = document.querySelector("#selection-button");

let entries = [];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function clip(text, max) {
  const value = String(text || "").trim();
  if (value.length <= max) return value;
  return value.slice(0, max - 1).trimEnd() + "…";
}

function formatTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("de-AT", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function paintKey(apiKey) {
  keyStatus.textContent = apiKey
    ? "API-Key ist lokal gespeichert."
    : "Noch kein API-Key gespeichert.";
}

function quote(text) {
  const value = String(text || "").trim() || "—";
  return value
    .split("\n")
    .map((line) => "> " + line)
    .join("\n");
}

function toMarkdown(items) {
  const lines = [
    "# Brainspace-Protokoll",
    "",
    "Exportiert am " + new Date().toLocaleString("de-AT") + ".",
    ""
  ];
  if (!items.length) {
    lines.push("_Noch keine Prüfungen._", "");
    return lines.join("\n");
  }
  items.forEach((entry, index) => {
    const mode = entry.verdict === "KONTEXT" || entry.mode === "explain" ? "Kontext" : "Faktencheck";
    lines.push(
      "## " +
        (index + 1) +
        ". " +
        (entry.verdict || entry.status || "OFFEN") +
        " — " +
        (entry.headline || "Ohne Fazit")
    );
    lines.push("");
    lines.push("- **Modus:** " + mode);
    lines.push("- **Zeit:** " + formatTime(entry.createdAt));
    lines.push("- **Seite:** " + (entry.pageTitle || "(ohne Titel)"));
    if (entry.pageUrl) lines.push("- **URL:** " + entry.pageUrl);
    if (entry.imageCount) lines.push("- **Bilder:** " + entry.imageCount + " mitgeschickt");
    lines.push("");
    lines.push("**Markierung**", "", quote(entry.selectedText), "");
    if (entry.context && entry.context !== entry.selectedText) {
      lines.push("**Absatz**", "", quote(entry.context), "");
    }
    if (entry.seen) lines.push(entry.videoWatched ? "**Im Video**" : "**Im Bild**", "", entry.seen, "");
    if (entry.explanation) lines.push("**Ergebnis**", "", entry.explanation, "");
    if (entry.error) lines.push("**Fehler**", "", entry.error, "");
    const sources = Array.isArray(entry.sources) ? entry.sources : [];
    lines.push("**Quellen**", "");
    if (!sources.length) lines.push("_Keine Quellen angegeben._", "");
    else {
      for (const source of sources) {
        if (!source?.url) continue;
        lines.push(mdLink(source.title, source.url));
      }
      lines.push("");
    }
    const messages = Array.isArray(entry.messages) ? entry.messages : [];
    if (messages.length) {
      lines.push("**Rückfragen**", "");
      for (const message of messages) {
        const who = message.role === "assistant" ? "Grok" : "Du";
        lines.push("**" + who + (message.withImage ? " (mit Bild)" : "") + ":** " + (message.content || ""), "");
        for (const source of message.sources || []) {
          if (source?.url) lines.push(mdLink(source.title, source.url));
        }
        if (message.sources?.length) lines.push("");
      }
    }
  });
  return lines.join("\n");
}

function addLink(parent, source) {
  if (!source?.url || !/^https?:\/\//i.test(source.url)) return;
  const item = el("li");
  const link = el("a", "", source.title || source.url);
  link.href = source.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  item.append(link);
  parent.append(item);
}

function renderEntries(next) {
  entries = Array.isArray(next) ? next : [];
  const noun = entries.length === 1 ? "Stelle" : "Stellen";
  count.textContent = entries.length + " " + noun;
  list.replaceChildren();
  if (!entries.length) {
    list.append(
      el(
        "p",
        "empty",
        "Noch keine Prüfungen. Markiere Text auf einer Seite und drücke Alt+F."
      )
    );
    return;
  }
  for (const entry of entries) {
    const card = el("article", "entry");
    const top = el("div", "entry-top");
    const badge = el("span", "badge");
    const pending = entry.status === "pending";
    const verdict = pending ? "PRÜFT" : entry.verdict || (entry.status === "error" ? "FEHLER" : "UNKLAR");
    badge.dataset.v = verdict;
    badge.append(el("i"), document.createTextNode(verdict));
    top.append(badge, el("time", "meta", formatTime(entry.createdAt)));
    card.append(top);
    card.append(el("h2", "", entry.headline || (pending ? "Grok liest diese Stelle…" : "Ohne Fazit")));
    const page = el("p", "meta page");
    if (entry.pageUrl && /^https?:\/\//i.test(entry.pageUrl)) {
      const link = el("a", "", entry.pageTitle || entry.pageUrl);
      link.href = entry.pageUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      page.append(link);
    } else {
      page.textContent = entry.pageTitle || "";
    }
    card.append(page);
    if (entry.selectedText) card.append(el("blockquote", "quote", "„" + clip(entry.selectedText, 220) + "“"));
    if (entry.seen) card.append(el("p", "meta", (entry.videoWatched ? "Im Video: " : "Im Bild: ") + entry.seen));
    if (entry.explanation) card.append(el("p", "explanation", entry.explanation));
    if (entry.error) card.append(el("p", "explanation", entry.error));
    const sources = el("ul", "sources");
    for (const source of entry.sources || []) addLink(sources, source);
    if (sources.childNodes.length) card.append(sources);
    const messages = entry.messages || [];
    if (messages.length) {
      card.append(el("p", "chat-note", messages.filter((item) => item.role === "user").length + " Rückfragen im Protokoll"));
    }
    list.append(card);
  }
}

function mdLink(title, url) {
  const safeTitle = String(title || url || "Quelle").replace(/[\[\]]/g, "");
  const safeUrl = String(url || "").replace(/\s/g, "");
  return "- [" + safeTitle + "](" + safeUrl + ")";
}

async function load() {
  if (!globalThis.chrome?.storage?.local) {
    paintKey("");
    renderEntries([]);
    return;
  }
  const bag = await chrome.storage.local.get(["apiKey", "model", "effort", "entries", "selectionButton"]);
  apiKeyInput.value = String(bag.apiKey || "");
  effortSelect.value = ["low", "medium", "high"].includes(bag.effort) ? bag.effort : "medium";
  selectionButton.checked = bag.selectionButton !== false;
  modelInput.value = String(bag.model || "").trim() || DEFAULT_MODEL;
  paintKey(String(bag.apiKey || "").trim());
  renderEntries(bag.entries);
}

document.querySelector("#settings").addEventListener("submit", async (event) => {
  event.preventDefault();
  const apiKey = apiKeyInput.value.trim();
  const model = modelInput.value.trim() || DEFAULT_MODEL;
  modelInput.value = model;
  await chrome.storage.local.set({ apiKey, model });
  paintKey(apiKey);
  actionStatus.textContent = "Gespeichert.";
});

copyButton.addEventListener("click", async () => {
  const markdown = toMarkdown(entries);
  try {
    await navigator.clipboard.writeText(markdown);
    actionStatus.textContent = "Protokoll kopiert.";
  } catch {
    const area = document.createElement("textarea");
    area.value = markdown;
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    actionStatus.textContent = ok ? "Protokoll kopiert." : "Kopieren fehlgeschlagen.";
  }
});

clearButton.addEventListener("click", async () => {
  if (!entries.length) {
    actionStatus.textContent = "Verlauf ist schon leer.";
    return;
  }
  if (!confirm("Alle gespeicherten Prüfungen löschen?")) return;
  await chrome.storage.local.set({ entries: [] });
  actionStatus.textContent = "Verlauf geleert.";
});

if (globalThis.chrome?.storage?.onChanged) {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.entries) renderEntries(changes.entries.newValue || []);
    if (changes.apiKey) paintKey(String(changes.apiKey.newValue || "").trim());
  });
}

async function loadPdfHandler() {
  const mime = globalThis.chrome?.mimeHandler;
  if (!mime?.getMimeHandlerOptions) {
    pdfHandler.disabled = true;
    pdfHandler.checked = false;
    return;
  }
  try {
    const options = await mime.getMimeHandlerOptions("application/pdf");
    pdfHandler.checked = options.enabled !== false;
  } catch {
    pdfHandler.disabled = true;
  }
}

pdfHandler.addEventListener("change", async () => {
  const mime = globalThis.chrome?.mimeHandler;
  if (!mime?.setMimeHandlerOptions) return;
  await mime.setMimeHandlerOptions("application/pdf", { enabled: pdfHandler.checked });
  actionStatus.textContent = pdfHandler.checked
    ? "PDFs öffnen sich in Brainspace."
    : "PDFs öffnen sich wieder im Browser-Viewer.";
});

effortSelect.addEventListener("change", async () => {
  if (!globalThis.chrome?.storage?.local) return;
  await chrome.storage.local.set({ effort: effortSelect.value });
  actionStatus.textContent = "Denkstufe gespeichert, gilt ab der nächsten Prüfung.";
});

selectionButton.addEventListener("change", async () => {
  if (!globalThis.chrome?.storage?.local) return;
  await chrome.storage.local.set({ selectionButton: selectionButton.checked });
  actionStatus.textContent = selectionButton.checked
    ? "Symbol erscheint beim Markieren."
    : "Symbol beim Markieren ausgeschaltet.";
});

openPdfButton.addEventListener("click", () => {
  if (!globalThis.chrome?.tabs?.create) return;
  chrome.tabs.create({ url: chrome.runtime.getURL("viewer.html") });
});

load();
loadPdfHandler();
