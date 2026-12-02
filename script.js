function buildPreviewPages(prefix, count) {
  return Array.from({ length: count }, (_, index) => {
    const page = String(index + 1).padStart(2, "0");
    return `${prefix}/page-${page}.png`;
  });
}

const notesLibrary = [
  {
    title: "微积分笔记",
    sampleTopics: "从映射读起，看定义域、值域和函数如何对应。",
    category: "数学",
    description: "站内先展出前 16 页，方便你先翻看结构与书写风格，再决定是否完整下载。",
    meta: ["预览 16 页", "微积分", "百度网盘"],
    shareLink: "https://pan.baidu.com/s/5iq-1MW8-DuYEoCSGssMv_Q",
    qrImage: "assets/baidu-notes-qr.jpg",
    previewCount: 16,
    sideTitle: "微积分完整笔记",
    sideCopy:
      "完整版本存放在百度网盘里。这里先展出前 16 页，供你判断内容密度、排版习惯与是否适合保存到自己的资料夹。",
    previewPages: buildPreviewPages("assets/note-previews/calculus", 16)
  },
  {
    title: "线性代数笔记",
    sampleTopics: "在行阶梯形里找主元，顺着手绘标注读懂消元。",
    category: "数学",
    description: "先开放 16 页站内预览，把整体结构、重点整理方式和笔记气质直接展示出来。",
    meta: ["预览 16 页", "线性代数", "百度网盘"],
    shareLink: "https://pan.baidu.com/s/5iq-1MW8-DuYEoCSGssMv_Q",
    qrImage: "assets/baidu-notes-qr.jpg",
    previewCount: 16,
    sideTitle: "线性代数完整笔记",
    sideCopy:
      "站内这部分像是资料馆里的样张，完整版本则放在百度网盘。若你觉得这一套整理方式适合自己，可以直接扫码或打开链接带走。",
    previewPages: buildPreviewPages("assets/note-previews/linear-algebra", 16)
  }
];

const libraryShelf = window.libraryShelf || [];

const bookshelfGrid = document.querySelector("#bookshelfGrid");
const notesGrid = document.querySelector("#notesGrid");
const modal = document.querySelector("#detailModal");
const modalTitle = document.querySelector("#modalTitle");
const modalBody = document.querySelector("#modalBody");
const modalMeta = document.querySelector("#modalMeta");
const readerModal = document.querySelector("#readerModal");
const readerCover = document.querySelector("#readerCover");
const readerBookMeta = document.querySelector("#readerBookMeta");
const readerBookTitle = document.querySelector("#readerBookTitle");
const readerBookDescription = document.querySelector("#readerBookDescription");
const readerToc = document.querySelector("#readerToc");
const readerPieceMeta = document.querySelector("#readerPieceMeta");
const readerPieceTitle = document.querySelector("#readerPieceTitle");
const readerMain = document.querySelector(".reader-main");
const readerContent = document.querySelector("#readerContent");
const notePreviewModal = document.querySelector("#notePreviewModal");
const notePreviewTitle = document.querySelector("#notePreviewTitle");
const notePreviewMeta = document.querySelector("#notePreviewMeta");

const notePreviewDownload = document.querySelector("#notePreviewDownload");
const notePageSelect = document.querySelector("#notePageSelect");
const notePrev = document.querySelector("#notePrev");
const noteNext = document.querySelector("#noteNext");
const notePreviewPages = document.querySelector("#notePreviewPages");
const notePreviewQr = document.querySelector("#notePreviewQr");
const notePreviewSideTitle = document.querySelector("#notePreviewSideTitle");
const notePreviewSideCopy = document.querySelector("#notePreviewSideCopy");
const navLinks = document.querySelectorAll(".nav a");
const overlayTimers = new WeakMap();
const OVERLAY_TRANSITION_MS = 520;

const tocToggle = document.querySelector("#readerTocToggle");
const readerPrev = document.querySelector("#readerPrev");
const readerNext = document.querySelector("#readerNext");
function expandReaderToc(expanded) {
  tocToggle.setAttribute("aria-expanded", String(expanded));
  tocToggle.textContent = expanded ? "收起目录" : "展开目录";
}
tocToggle.addEventListener("click", () => expandReaderToc(tocToggle.getAttribute("aria-expanded") !== "true"));

let activeBookId = null;
let readerTrigger = null;
let noteTrigger = null;

function showOverlay(element) {
  if (!element) {
    return;
  }

  const timer = overlayTimers.get(element);
  if (timer) {
    window.clearTimeout(timer);
    overlayTimers.delete(element);
  }

  element.hidden = false;
  element.classList.remove("is-closing");
  element.getBoundingClientRect();
  element.classList.add("is-open");
}

function hideOverlay(element, onHidden) {
  if (!element || element.hidden) {
    if (onHidden) {
      onHidden();
    }
    return;
  }

  const timer = overlayTimers.get(element);
  if (timer) {
    window.clearTimeout(timer);
  }

  element.classList.remove("is-open");
  element.classList.add("is-closing");

  const timeoutId = window.setTimeout(() => {
    element.hidden = true;
    element.classList.remove("is-closing");
    overlayTimers.delete(element);
    if (onHidden) {
      onHidden();
    }
    setOverlayLock();
  }, element === readerModal && bookFlight ? bookTransitionMs + 30 : OVERLAY_TRANSITION_MS);

  overlayTimers.set(element, timeoutId);
}

function setOverlayLock() {
  const hasOpenOverlay = !modal.hidden || !readerModal.hidden || !notePreviewModal.hidden;
  document.body.style.overflow = hasOpenOverlay ? "hidden" : "";
}

function renderBookshelf() {
  if (!bookshelfGrid) {
    return;
  }

  bookshelfGrid.innerHTML = "";
  libraryShelf.forEach((book) => {
    const card = document.createElement("article");
    card.className = "book-card";
    card.dataset.tone = book.tone;

    card.innerHTML = `
      <button class="book-cover" type="button" aria-label="阅读《${book.title}》">
        <span class="book-mark">${book.type}</span>
        <span class="book-title">${book.title}</span>

        <span class="cover-arrow" aria-hidden="true">↗</span>
      </button>
      <div class="book-meta">${book.meta}</div>
      <p class="book-summary">${book.summary}</p>
    `;

    const cover = card.querySelector(".book-cover");
    cover.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const bounds = card.getBoundingClientRect();
      const fraction = (event.clientX - bounds.left) / bounds.width;
      cover.style.setProperty("--cover-angle", (-5 - 5 * fraction) + "deg");
    });
    cover.disabled = !book.pieces.length;
    if (cover.disabled) card.querySelector(".book-meta").textContent = "正文暂未载入";
    cover.addEventListener("click", () => openReader(book.id, 0, cover));
    bookshelfGrid.appendChild(card);
  });
}

function renderNotes() {
  if (!notesGrid) {
    return;
  }

  notesGrid.innerHTML = "";
  notesLibrary.forEach((note) => {
    const card = document.createElement("article");
    card.className = "note-card";
    card.innerHTML = `
      <div class="note-copy">
        <h3>${note.title}</h3>
        <p>${note.sampleTopics}</p>
        <div class="note-card-actions">
          <button class="button secondary note-preview-button" type="button">翻看 ${note.previewPages.length} 页</button>
          <a href="${note.shareLink}" target="_blank" rel="noreferrer">网盘下载 ↗</a>
        </div>
      </div>
      <button class="note-sample" type="button" aria-label="预览${note.title}第 3 页">
        <img loading="lazy" alt="" src="${note.previewPages[2].replace("page-03.png", "sample.jpg")}">
      </button>
    `;
    card.querySelector(".note-preview-button").onclick = event => openNotePreview(note, 0, event.currentTarget);
    card.querySelector(".note-sample").onclick = event => openNotePreview(note, 2, event.currentTarget);
    notesGrid.appendChild(card);
  });
}

function renderPieceContent(piece) {
  readerContent.innerHTML = "";

  if (piece.layout === "poem") {
    const wrapper = document.createElement("div");
    wrapper.className = "reader-poem";

    piece.body
      .trim()
      .split(/\n\s*\n/g)
      .forEach((stanza) => {
        const paragraph = document.createElement("p");
        const lines = stanza.split("\n").map((line) => line.trim()).filter(Boolean);

        if (lines.length > 0 && lines.every(isPoemMetaLine)) {
          paragraph.classList.add("is-meta");
        }

        lines.forEach((line, index) => {
          if (index > 0) {
            paragraph.appendChild(document.createElement("br"));
          }
          paragraph.append(line);
        });

        wrapper.appendChild(paragraph);
      });

    readerContent.appendChild(wrapper);
    return;
  }

  piece.body
    .trim()
    .split(/\n\s*\n/g)
    .forEach((block) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = block;
      readerContent.appendChild(paragraph);
    });
}

function renderReader(bookId, pieceIndex) {
  const book = libraryShelf.find((entry) => entry.id === bookId);
  if (!book || !book.pieces || book.pieces.length === 0) {
    return;
  }

  const piece = book.pieces[pieceIndex];
  const changedBook = activeBookId !== bookId;
  activeBookId = bookId;

  readerCover.dataset.tone = book.tone;
  readerCover.style.setProperty("--reader-a", getToneColors(book.tone).a);
  readerCover.style.setProperty("--reader-b", getToneColors(book.tone).b);
  readerBookMeta.textContent = `${book.type} / ${book.meta}`;
  readerBookTitle.textContent = book.title;
  readerBookDescription.textContent = book.readerDescription;

  readerPieceMeta.textContent = `${book.title} / ${pieceIndex + 1} of ${book.pieces.length}`;
  readerPieceTitle.textContent = piece.title;
  readerPieceTitle.classList.toggle("is-poem-title", piece.layout === "poem");
  readerPieceMeta.classList.toggle("is-poem-meta", piece.layout === "poem");
  readerMain.classList.toggle("is-poem", piece.layout === "poem");

  const turnTo = (index) => {
    renderReader(bookId, index);
    expandReaderToc(false);
    readerPieceTitle.focus({ preventScroll: true });
  };

  if (changedBook) {
    readerToc.replaceChildren();
    book.pieces.forEach((entry, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = entry.title;
      button.addEventListener("click", () => turnTo(index));
      readerToc.appendChild(button);
    });
  }
  Array.from(readerToc.children).forEach((button, index) => {
    button.classList.toggle("is-active", index === pieceIndex);
    if (index === pieceIndex) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const active = readerToc.children[pieceIndex];
  if (active.offsetTop < readerToc.scrollTop || active.offsetTop + active.offsetHeight > readerToc.scrollTop + readerToc.clientHeight) {
    readerToc.scrollTop = active.offsetTop - readerToc.clientHeight / 2;
  }
  for (const [button, index, label] of [[readerPrev, pieceIndex - 1, "上一篇"], [readerNext, pieceIndex + 1, "下一篇"]]) {
    const target = book.pieces[index];
    button.hidden = !target;
    button.textContent = target ? target.title : "";
    if (target) button.setAttribute("aria-label", label + "：" + target.title);
    button.onclick = target ? () => turnTo(index) : null;
  }

  renderPieceContent(piece);
  readerMain.classList.remove("piece-enter");
  readerMain.getBoundingClientRect();
  readerMain.classList.add("piece-enter");
  readerMain.scrollTop = 0;
}

function isPoemMetaLine(line) {
  return (
    line.startsWith("——") ||
    line.startsWith("作于") ||
    /^\d{4}[.\-\/年]/.test(line) ||
    /^\d{4}\.\d{1,2}\.\d{1,2}/.test(line)
  );
}

function normalizeSourceText(text) {
  return text
    .replace(/\r/g, "")
    .replace(/[\u2028\u2029]/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/^[ \t]*•[ \t]*/gm, "")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n");
}

function parseNovelSource(text) {
  const normalized = normalizeSourceText(text);
  const lines = normalized.split("\n").map((line) => line.trim());
  const pieces = [];
  let currentTitle = null;
  let buffer = [];
  let reachedDirectory = false;

  const flush = () => {
    if (!currentTitle) {
      return;
    }

    const content = buffer.filter(Boolean).join("\n\n").trim();
    pieces.push({
      title: currentTitle,
      layout: "prose",
      body: content
    });
    buffer = [];
  };

  lines.forEach((line) => {
    if (!line) {
      return;
    }

    if (!reachedDirectory) {
      if (line === "目录") {
        reachedDirectory = true;
        currentTitle = "目录";
      }
      return;
    }

    if (/^第[一二三四五六七八九十百零]+话/.test(line) && !line.includes("··")) {
      flush();
      currentTitle = line;
      return;
    }

    if (line === "目录") {
      flush();
      currentTitle = "目录";
      return;
    }

    if (currentTitle === "目录") {
      buffer.push(line.replace(/·+\d+$/, "").trim());
      return;
    }

    buffer.push(line);
  });

  flush();

  return pieces.filter((piece) => piece.title !== "作者介绍" && piece.body);
}

async function loadDynamicLibraryContent() {
  const sourceBooks = libraryShelf.filter((book) => book.sourcePath);

  await Promise.all(
    sourceBooks.map(async (book) => {
      try {
        const response = await fetch(book.sourcePath);
        if (!response.ok) {
          return;
        }

        const text = await response.text();
        if (book.id === "mountain") {
          book.pieces = parseNovelSource(text);
          const chapterCount = book.pieces.filter((piece) => piece.title !== "目录").length;
          book.meta = `${chapterCount} 章`;
        }
      } catch (error) {
        console.error(`Failed to load ${book.title}`, error);
      }
    })
  );
}

function getToneColors(tone) {
  const palette = {
    xifeng: { a: "#5479bc", b: "#93b3e7" },
    moonlight: { a: "#7084b6", b: "#c1c7ef" },
    mountain: { a: "#607489", b: "#b2c0cd" }
  };

  return palette[tone] || palette.xifeng;
}

function openModal(title, body, meta) {
  modalTitle.textContent = title;
  modalBody.textContent = body;
  modalMeta.textContent = meta;
  showOverlay(modal);
  setOverlayLock();
}

function closeModal() {
  hideOverlay(modal);
}

const bookTransitionMs = 680;
let bookFlight = null;

function animateBookCover(closing) {
  if (bookFlight) {
    if (closing) {
      for (const animation of bookFlight.animations) {
        animation.updatePlaybackRate(-animation.effect.getTiming().duration / bookTransitionMs);
      }
    }
    return;
  }
  const card = readerTrigger?.closest(".book-card");
  const cover = card?.querySelector(".book-cover");
  if (!cover || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const source = cover.getBoundingClientRect();
  if (source.bottom <= 0 || source.top >= innerHeight) return;

  const panel = readerModal.querySelector(".reader-panel");
  // Measure the final layout before applying the cover-to-reader transform.
  panel.classList.add("is-unfolding");
  const bounds = panel.getBoundingClientRect();
  const scaleX = source.width / bounds.width;
  const scaleY = source.height / bounds.height;
  const fromCover = `translate(${source.left - bounds.left}px, ${source.top - bounds.top}px) scale(${scaleX}, ${scaleY})`;
  const flight = document.createElement("div");
  flight.className = closing ? "book-flight" : "book-flight is-opening";
  flight.dataset.tone = card.dataset.tone;
  flight.setAttribute("aria-hidden", "true");
  flight.inert = true;
  Object.assign(flight.style, { width: source.width + "px", height: source.height + "px",
    transform: `scale(${1 / scaleX}, ${1 / scaleY})` });
  const leaf = cover.cloneNode(true);
  flight.append(leaf);
  panel.append(flight);
  const timing = { duration: closing ? bookTransitionMs : 880, fill: "both", direction: closing ? "reverse" : "normal" };
  const travel = panel.animate([
    { transform: fromCover, borderRadius: "4px", easing: "cubic-bezier(.34,.02,.18,1)" },
    { transform: "none", borderRadius: getComputedStyle(panel).borderRadius }
  ], timing);
  const animations = [travel];
  if (closing) animations.push(flight.animate([
    { opacity: 1 }, { opacity: 1, offset: .24 },
    { opacity: 0, offset: .82 }, { opacity: 0 }
  ], timing));
  const hinge = leaf.animate(closing ? [
    { transform: "perspective(1100px) rotateY(-5deg)", offset: 0 },
    { transform: "perspective(1100px) rotateY(-12deg)", offset: .23, easing: "cubic-bezier(.42,0,.22,1)" },
    { transform: "perspective(1100px) rotateY(-151deg)" }
  ] : [
    { transform: "perspective(1100px) rotateY(-5deg)", boxShadow: "2px 2px 5px #241e1526",
      easing: "cubic-bezier(.42,.02,.4,1)" },
    { transform: "perspective(1100px) rotateY(-162deg)", boxShadow: "12px 4px 22px #241e152e" }
  ], timing);
  cover.style.visibility = "hidden";
  animations.push(hinge);
  bookFlight = { animations };
  travel.onfinish = () => {
    if (readerModal.classList.contains("is-closing")) panel.style.visibility = "hidden";
    flight.remove();
    panel.classList.remove("is-unfolding");
    travel.cancel();
    cover.style.removeProperty("visibility");
    bookFlight = null;
  };
}

function openReader(bookId, pieceIndex, trigger = document.activeElement) {
  readerTrigger = trigger;
  expandReaderToc(false);
  renderReader(bookId, pieceIndex);
  readerModal.querySelector(".reader-panel").style.removeProperty("visibility");
  showOverlay(readerModal);
  animateBookCover(false);
  readerModal.querySelector(".reader-close").focus({ preventScroll: true });
  setOverlayLock();
}

function closeReader() {
  if (readerModal.hidden || readerModal.classList.contains("is-closing")) return;
  animateBookCover(true);
  hideOverlay(readerModal, () => readerTrigger?.focus({ preventScroll: true }));
}

function openNotePreview(note, initialPage, trigger) {
  noteTrigger = trigger;
  notePreviewTitle.textContent = note.title;
  notePreviewMeta.textContent = "课程笔记 / 样张";
  notePreviewDownload.href = note.shareLink;
  notePreviewSideTitle.textContent = note.sideTitle;
  notePreviewSideCopy.textContent = "扫码打开百度网盘，保存完整笔记。";
  notePreviewQr.src = note.qrImage;
  notePreviewQr.alt = note.title + "下载二维码";
  notePageSelect.replaceChildren(...note.previewPages.map((_, index) =>
    new Option(`第 ${index + 1} 页 / 共 ${note.previewPages.length} 页`, String(index))));
  const thumbs = document.querySelector("#noteThumbs");
  const buttons = note.previewPages.map((src, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "查看第 " + (index + 1) + " 页");
    const img = new Image();
    img.src = src.replace(/page-(\d+)\.png$/, "thumbs/page-$1.jpg");
    img.alt = "";
    button.append(img, String(index + 1).padStart(2, "0"));
    button.onclick = () => showPage(index);
    return button;
  });
  thumbs.replaceChildren(...buttons);
  function showPage(index) {
    buttons.forEach((button, i) => button.setAttribute("aria-current", String(i === index)));
    buttons[index].scrollIntoView({block: "nearest", inline: "nearest"});
    const sheet = new Image();
    sheet.alt = `${note.title} · 第 ${index + 1} 页`;
    sheet.src = note.previewPages[index];
    notePreviewPages.replaceChildren(sheet);
    notePreviewPages.scrollTop = 0;
    notePageSelect.selectedIndex = index;
    notePrev.disabled = index === 0;
    noteNext.disabled = index === note.previewPages.length - 1;
  }
  notePrev.onclick = () => showPage(notePageSelect.selectedIndex - 1);
  noteNext.onclick = () => showPage(notePageSelect.selectedIndex + 1);
  notePageSelect.onchange = () => showPage(notePageSelect.selectedIndex);
  showOverlay(notePreviewModal);
  showPage(initialPage);
  notePreviewModal.querySelector(".note-preview-close").focus({ preventScroll: true });
  setOverlayLock();
}

function closeNotePreview() {
  hideOverlay(notePreviewModal, () => noteTrigger?.focus({ preventScroll: true }));
}

function setupSectionSpy() {
  const sections = document.querySelectorAll("main section[id]");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        navLinks.forEach((link) => {
          const matches = link.getAttribute("href") === `#${entry.target.id}`;
          link.classList.toggle("is-active", matches);
        });
      });
    },
    {
      threshold: 0.45,
      rootMargin: "-10% 0px -30% 0px"
    }
  );

  sections.forEach((section) => observer.observe(section));
}

function setupOverlayControls() {
  modal.addEventListener("click", (event) => {
    if (event.target.hasAttribute("data-close-modal")) {
      closeModal();
    }
  });

  readerModal.addEventListener("click", (event) => {
    if (event.target.hasAttribute("data-close-reader")) {
      closeReader();
    }
  });

  notePreviewModal.addEventListener("click", (event) => {
    if (event.target.hasAttribute("data-close-note-preview")) {
      closeNotePreview();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") {
      return;
    }

    if (!notePreviewModal.hidden) {
      closeNotePreview();
      return;
    }

    if (!readerModal.hidden) {
      closeReader();
      return;
    }

    if (!modal.hidden) {
      closeModal();
    }
  });
}

function setYear() {
  const yearNode = document.querySelector("#year");
  if (yearNode) {
    yearNode.textContent = new Date().getFullYear();
  }
}

async function init() {
  setupOverlayControls();
  try {
    await loadDynamicLibraryContent();
  } catch (error) {
    console.error("Failed to initialize dynamic library content", error);
  }

  renderBookshelf();
  renderNotes();
  setupSectionSpy();
  setYear();
}

init();
