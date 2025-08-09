/* Meme Tool with Modal & History (Vanilla JS) */

/* ========== DOM ========== */
const fileInput = document.getElementById("file-input");
const dropzone = document.getElementById("dropzone");
const canvas = document.getElementById("meme-canvas");
const ctx = canvas.getContext("2d", { alpha: false });

const topText = document.getElementById("top-text");
const bottomText = document.getElementById("bottom-text");
const fontFamily = document.getElementById("font-family");
const fontSize = document.getElementById("font-size");
const fontSizeVal = document.getElementById("font-size-val");
const fontColor = document.getElementById("font-color");
const strokeColor = document.getElementById("stroke-color");
const strokeWidth = document.getElementById("stroke-width");
const textAlign = document.getElementById("text-align");
const textShadow = document.getElementById("text-shadow");
const topY = document.getElementById("top-y");
const bottomY = document.getElementById("bottom-y");
const topYVal = document.getElementById("top-y-val");
const bottomYVal = document.getElementById("bottom-y-val");

const downloadBtn = document.getElementById("download");
const resetBtn = document.getElementById("reset");
const fitBtn = document.getElementById("fit");

const modalBack = document.getElementById("modal-back");
const modalCancel = document.getElementById("modal-cancel");
const modalReset = document.getElementById("modal-reset");

const historyList = document.getElementById("history-list");
const historyEmpty = document.getElementById("history-empty");
const clearHistoryBtn = document.getElementById("clear-history");

/* ========== State ========== */
const SETTINGS_KEY = "meme_tool_settings_v2";
const HISTORY_KEY = "meme_tool_history_v2";
const HISTORY_MAX = 8;

let img = new Image();
let imgLoaded = false;
let naturalW = 800,
  naturalH = 450;

/* ========== Helpers: storage ========== */
function saveSettingsLocal(s) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}
function loadSettingsLocal() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
  } catch (e) {
    return {};
  }
}
function saveHistory(arr) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(arr));
}
function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch (e) {
    return [];
  }
}

/* ========== Helpers: UI ========== */
function setCanvasSize(w, h) {
  canvas.width = w;
  canvas.height = h;
  draw();
}
function clearCanvas(w, h) {
  canvas.width = w;
  canvas.height = h;
  ctx.fillStyle = "#11161a";
  ctx.fillRect(0, 0, w, h);
}

/* ========== Drawing ========== */
function drawPlaceholder() {
  clearCanvas(800, 450);
  ctx.fillStyle = "#334155";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#e6eef6";
  ctx.font = "20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Upload an image to start", canvas.width / 2, canvas.height / 2);
}

function draw() {
  if (!imgLoaded) {
    drawPlaceholder();
    return;
  }

  // Fit image (contain) in canvas while preserving aspect ratio
  const cw = canvas.width,
    ch = canvas.height;
  const ratio = Math.min(cw / img.width, ch / img.height);
  const iw = Math.round(img.width * ratio);
  const ih = Math.round(img.height * ratio);
  const ix = Math.round((cw - iw) / 2);
  const iy = Math.round((ch - ih) / 2);

  // background & image
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, ix, iy, iw, ih);

  // text parameters
  const fs = parseInt(fontSize.value, 10);
  ctx.textBaseline = "top";
  ctx.textAlign = textAlign.value;
  ctx.lineJoin = "round";
  ctx.font = `${fs}px ${fontFamily.value}`;
  ctx.fillStyle = fontColor.value;
  ctx.strokeStyle = strokeColor.value;
  ctx.lineWidth = Math.max(1, parseInt(strokeWidth.value, 10));

  const alignX =
    textAlign.value === "left"
      ? ix + 8
      : textAlign.value === "right"
      ? ix + iw - 8
      : ix + iw / 2;

  // top
  const topPercent = parseInt(topY.value, 10) / 100;
  const topPos = iy + ih * topPercent;
  drawWrappedText(
    ctx,
    topText.value.toUpperCase(),
    alignX,
    topPos,
    fs,
    fontFamily.value,
    iw - 16,
    "top"
  );

  // bottom
  const bottomPercent = parseInt(bottomY.value, 10) / 100;
  const bottomPos = iy + ih - ih * bottomPercent - fs;
  drawWrappedText(
    ctx,
    bottomText.value.toUpperCase(),
    alignX,
    bottomPos,
    fs,
    fontFamily.value,
    iw - 16,
    "bottom"
  );
}

function drawWrappedText(
  context,
  text,
  x,
  y,
  fontSizePx,
  fontFamilyStr,
  maxWidth,
  position
) {
  if (!text) return;
  context.font = `${fontSizePx}px ${fontFamilyStr}`;
  context.fillStyle = fontColor.value;
  context.strokeStyle = strokeColor.value;
  context.lineWidth = Math.max(1, parseInt(strokeWidth.value, 10));

  const words = text.split(" ").filter(Boolean);
  const lines = [];
  let line = "";
  for (let w of words) {
    const test = line ? line + " " + w : w;
    const m = context.measureText(test);
    if (m.width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineHeight = fontSizePx + 6;
  const totalHeight = lines.length * lineHeight;
  let startY = y;
  if (position !== "top") {
    startY = y - totalHeight + fontSizePx * 0.2;
  }

  for (let i = 0; i < lines.length; i++) {
    const txt = lines[i];
    const lineY = startY + i * lineHeight;
    if (textShadow.checked) {
      context.save();
      context.shadowColor = "rgba(0,0,0,0.6)";
      context.shadowBlur = 6;
    }
    if (parseInt(strokeWidth.value, 10) > 0) context.strokeText(txt, x, lineY);
    context.fillText(txt, x, lineY);
    if (textShadow.checked) context.restore();
  }
}

/* ========== Image loading ========== */
function loadImageFromFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    img = new Image();
    img.onload = () => {
      imgLoaded = true;
      naturalW = img.width;
      naturalH = img.height;
      // set canvas size to image natural size (capped)
      const cap = 1200;
      const scale = Math.min(cap / naturalW, cap / naturalH, 1);
      canvas.width = Math.round(naturalW * scale);
      canvas.height = Math.round(naturalH * scale);
      draw();
      // persist current settings immediately (not image binary)
      persistSettings();
    };
    img.onerror = () =>
      alert("Could not load the image (file may be corrupt).");
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

/* ========== Dropzone & file input ========== */
dropzone.addEventListener("click", () => fileInput.click());
dropzone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") fileInput.click();
});

dropzone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropzone.style.borderColor = "#6b46ff";
});
dropzone.addEventListener("dragleave", () => {
  dropzone.style.borderColor = "";
});
dropzone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropzone.style.borderColor = "";
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) loadImageFromFile(f);
});

fileInput.addEventListener("change", (e) => {
  const f = e.target.files && e.target.files[0];
  if (f) loadImageFromFile(f);
});

/* ========== Controls binding ========== */
const uiElements = [
  topText,
  bottomText,
  fontFamily,
  fontSize,
  fontColor,
  strokeColor,
  strokeWidth,
  textAlign,
  textShadow,
  topY,
  bottomY,
];

uiElements.forEach((el) => {
  el.addEventListener("input", () => {
    fontSizeVal.textContent = fontSize.value + "px";
    topYVal.textContent = topY.value + "%";
    bottomYVal.textContent = bottomY.value + "%";
    draw();
    persistSettings();
  });
});

/* ========== Fit to image ========== */
fitBtn.addEventListener("click", () => {
  if (!imgLoaded) return alert("Upload an image first");
  const cap = 1200;
  const scale = Math.min(cap / naturalW, cap / naturalH, 1);
  setCanvasSize(Math.round(naturalW * scale), Math.round(naturalH * scale));
});

/* ========== Modal reset flow ========== */
resetBtn.addEventListener("click", () => openModal());
modalCancel.addEventListener("click", () => closeModal());
modalBack.addEventListener("click", (e) => {
  if (e.target === modalBack) closeModal();
});

function openModal() {
  modalBack.style.display = "flex";
  modalBack.setAttribute("aria-hidden", "false");
  // force reflow for animation
  requestAnimationFrame(() =>
    document.querySelector(".modal").classList.add("show")
  );
}
function closeModal() {
  const modal = document.querySelector(".modal");
  modal.classList.remove("show");
  modalBack.setAttribute("aria-hidden", "true");
  setTimeout(() => (modalBack.style.display = "none"), 220);
}

modalReset.addEventListener("click", () => {
  // perform full reset
  localStorage.removeItem(SETTINGS_KEY);
  imgLoaded = false;
  img = new Image();
  // reset UI
  topText.value = "";
  bottomText.value = "";
  fontFamily.value = "Impact, Arial Black, sans-serif";
  fontSize.value = 48;
  fontSizeVal.textContent = "48px";
  fontColor.value = "#ffffff";
  strokeColor.value = "#000000";
  strokeWidth.value = 3;
  textAlign.value = "center";
  textShadow.checked = true;
  topY.value = 6;
  bottomY.value = 6;
  topYVal.textContent = "6%";
  bottomYVal.textContent = "6%";
  draw();
  closeModal();
});

/* ========== Download & History ========== */
downloadBtn.addEventListener("click", async () => {
  if (!imgLoaded) return alert("Upload an image first");
  // export at higher resolution where possible
  const exportCap = 1600;
  const scale = Math.min(exportCap / naturalW, exportCap / naturalH, 1);
  const exportW = Math.round(naturalW * scale);
  const exportH = Math.round(naturalH * scale);

  // create offscreen canvas
  const off = document.createElement("canvas");
  off.width = exportW;
  off.height = exportH;
  const octx = off.getContext("2d", { alpha: false });

  // draw image fitted (contain)
  const ratio = Math.min(exportW / img.width, exportH / img.height);
  const iw = Math.round(img.width * ratio);
  const ih = Math.round(img.height * ratio);
  const ix = Math.round((exportW - iw) / 2);
  const iy = Math.round((exportH - ih) / 2);

  octx.fillStyle = "#000";
  octx.fillRect(0, 0, exportW, exportH);
  octx.drawImage(img, ix, iy, iw, ih);

  // draw text to offscreen using same wrapping logic
  function drawWrappedOn(
    offCtx,
    text,
    x,
    y,
    fontSizePx,
    fontFamilyStr,
    maxWidth,
    position
  ) {
    if (!text) return;
    offCtx.font = `${fontSizePx}px ${fontFamilyStr}`;
    offCtx.fillStyle = fontColor.value;
    offCtx.strokeStyle = strokeColor.value;
    offCtx.lineWidth = Math.max(
      1,
      parseInt(strokeWidth.value, 10) * (exportW / canvas.width)
    );
    offCtx.textAlign = textAlign.value;
    offCtx.textBaseline = "top";
    const words = text.split(" ").filter(Boolean);
    const lines = [];
    let line = "";
    for (let w of words) {
      const test = line ? line + " " + w : w;
      const m = offCtx.measureText(test);
      if (m.width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    if (line) lines.push(line);
    const lineHeight = fontSizePx + 6;
    const totalHeight = lines.length * lineHeight;
    let startY = y;
    if (position !== "top") startY = y - totalHeight + fontSizePx * 0.2;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i];
      const ly = startY + i * lineHeight;
      if (textShadow.checked) {
        offCtx.save();
        offCtx.shadowColor = "rgba(0,0,0,0.6)";
        offCtx.shadowBlur = 6;
      }
      if (parseInt(strokeWidth.value, 10) > 0) offCtx.strokeText(t, x, ly);
      offCtx.fillText(t, x, ly);
      if (textShadow.checked) offCtx.restore();
    }
  }

  const fontScale = exportW / canvas.width;
  const fs = parseInt(fontSize.value, 10) * fontScale;
  const alignX =
    textAlign.value === "left"
      ? ix + 8
      : textAlign.value === "right"
      ? ix + iw - 8
      : ix + iw / 2;
  const topPos = iy + ih * (parseInt(topY.value, 10) / 100);
  const bottomPos = iy + ih - ih * (parseInt(bottomY.value, 10) / 100) - fs;

  // set font styles on offCtx
  octx.font = `${fs}px ${fontFamily.value}`;
  octx.textAlign = textAlign.value;
  octx.textBaseline = "top";
  // fill & stroke are used inside drawWrappedOn
  drawWrappedOn(
    octx,
    topText.value.toUpperCase(),
    alignX,
    topPos,
    fs,
    fontFamily.value,
    exportW - 20,
    "top"
  );
  drawWrappedOn(
    octx,
    bottomText.value.toUpperCase(),
    alignX,
    bottomPos,
    fs,
    fontFamily.value,
    exportW - 20,
    "bottom"
  );

  // convert to blob and trigger download
  off.toBlob(
    (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "meme.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      // also save to history: create thumbnail and save settings + thumbnail + dataURL small
      saveMemeToHistory(off);
    },
    "image/png",
    0.92
  );
});

function saveMemeToHistory(exportCanvas) {
  // thumbnail generation: scale down to 300px width
  const thumbW = 300;
  const ratio = thumbW / exportCanvas.width;
  const thumbH = Math.round(exportCanvas.height * ratio);
  const thumb = document.createElement("canvas");
  thumb.width = thumbW;
  thumb.height = thumbH;
  const tctx = thumb.getContext("2d", { alpha: false });
  tctx.fillStyle = "#000";
  tctx.fillRect(0, 0, thumbW, thumbH);
  tctx.drawImage(exportCanvas, 0, 0, thumbW, thumbH);

  const thumbData = thumb.toDataURL("image/png");

  // store full exportDataURL (could be large) — or store only thumbnail + settings.
  // For privacy and space, we'll store only the thumbnail + compressed settings + dataURL of exported (optional).
  // To keep history useful, store the export as dataURL but ensure limit to HISTORY_MAX.
  const exportData = exportCanvas.toDataURL("image/png");

  const entry = {
    id: Date.now(),
    thumbnail: thumbData,
    dataUrl: exportData,
    settings: {
      topText: topText.value,
      bottomText: bottomText.value,
      fontFamily: fontFamily.value,
      fontSize: fontSize.value,
      fontColor: fontColor.value,
      strokeColor: strokeColor.value,
      strokeWidth: strokeWidth.value,
      textAlign: textAlign.value,
      textShadow: textShadow.checked,
      topY: topY.value,
      bottomY: bottomY.value,
    },
  };

  const hist = loadHistory();
  hist.unshift(entry);
  if (hist.length > HISTORY_MAX) hist.pop();
  saveHistory(hist);
  renderHistory();
}

/* ========== History UI ========== */
function renderHistory() {
  const hist = loadHistory();
  historyList.innerHTML = "";
  if (hist.length === 0) {
    historyEmpty.style.display = "block";
    return;
  } else historyEmpty.style.display = "none";

  hist.forEach((item) => {
    const el = document.createElement("div");
    el.className = "history-item";
    el.setAttribute("role", "listitem");
    el.innerHTML = `
      <img class="history-thumb" src="${item.thumbnail}" alt="Meme thumbnail">
      <div class="history-meta">${item.settings.topText || "—"} • ${
      item.settings.bottomText || "—"
    }</div>
    `;
    el.addEventListener("click", () => {
      restoreFromHistory(item);
    });
    historyList.appendChild(el);
  });
}

function restoreFromHistory(item) {
  // set image to the full dataUrl if present
  if (item.dataUrl) {
    const loader = new Image();
    loader.onload = () => {
      img = loader;
      imgLoaded = true;
      naturalW = img.width;
      naturalH = img.height;
      // set canvas to stored export size but capped
      const cap = 1200;
      const scale = Math.min(cap / naturalW, cap / naturalH, 1);
      canvas.width = Math.round(naturalW * scale);
      canvas.height = Math.round(naturalH * scale);

      // restore settings
      const s = item.settings || {};
      topText.value = s.topText || "";
      bottomText.value = s.bottomText || "";
      fontFamily.value = s.fontFamily || fontFamily.value;
      fontSize.value = s.fontSize || fontSize.value;
      fontColor.value = s.fontColor || fontColor.value;
      strokeColor.value = s.strokeColor || strokeColor.value;
      strokeWidth.value = s.strokeWidth || strokeWidth.value;
      textAlign.value = s.textAlign || textAlign.value;
      textShadow.checked = !!s.textShadow;
      topY.value = s.topY || topY.value;
      bottomY.value = s.bottomY || bottomY.value;

      // update UI labels
      fontSizeVal.textContent = fontSize.value + "px";
      topYVal.textContent = topY.value + "%";
      bottomYVal.textContent = bottomY.value + "%";

      // persist settings
      persistSettings();
      draw();
    };
    loader.src = item.dataUrl;
  }
}

clearHistoryBtn.addEventListener("click", () => {
  if (!confirm("Clear meme history?")) return;
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

/* ========== Persist current UI settings (no image) ========== */
function persistSettings() {
  const s = {
    topText: topText.value,
    bottomText: bottomText.value,
    fontFamily: fontFamily.value,
    fontSize: fontSize.value,
    fontColor: fontColor.value,
    strokeColor: strokeColor.value,
    strokeWidth: strokeWidth.value,
    textAlign: textAlign.value,
    textShadow: textShadow.checked,
    topY: topY.value,
    bottomY: bottomY.value,
    // image is not saved here (to avoid large storage); history entries keep exported images
  };
  saveSettingsLocal(s);
}

/* ========== Load saved UI settings on start ========== */
function loadAndApplySettings() {
  const s = loadSettingsLocal();
  if (!s) return;
  topText.value = s.topText || "";
  bottomText.value = s.bottomText || "";
  fontFamily.value = s.fontFamily || fontFamily.value;
  fontSize.value = s.fontSize || fontSize.value;
  fontSizeVal.textContent = fontSize.value + "px";
  fontColor.value = s.fontColor || fontColor.value;
  strokeColor.value = s.strokeColor || strokeColor.value;
  strokeWidth.value = s.strokeWidth || strokeWidth.value;
  textAlign.value = s.textAlign || textAlign.value;
  textShadow.checked = !!s.textShadow;
  topY.value = s.topY || topY.value;
  bottomY.value = s.bottomY || bottomY.value;
  topYVal.textContent = topY.value + "%";
  bottomYVal.textContent = bottomY.value + "%";
}

/* ========== Init ========== */
loadAndApplySettings();
renderHistory();
draw();

/* ========== Accessibility nicety: keyboard shortcuts ========== */
// Ctrl/Cmd + Enter => download
window.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault();
    downloadBtn.click();
  }
});
