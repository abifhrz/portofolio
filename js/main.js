(function () {
  "use strict";

  const navLinks = document.querySelectorAll("[data-nav]");
  const sections = Array.from(document.querySelectorAll("[data-section]"));
  const track = document.querySelector(".stage-track");
  const order = ["summary", "education", "skills", "experience", "projects", "contact"];
  const pagerNum = document.getElementById("pager-num");
  const pagerName = document.getElementById("pager-name");
  const prevBtn = document.querySelector('.pager-btn[data-dir="prev"]');
  const nextBtn = document.querySelector('.pager-btn[data-dir="next"]');
  let current = 0;

  const DECODE_GLYPHS = "!<>-_\\/[]{}—=+*^?#________";
  const FRAME_CHARS = "─│┌┐└┘";
  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function playDecode(el) {
    if (!el || el._decoding) return;
    const finalText = el.dataset.final || el.textContent;
    el.dataset.final = finalText;
    if (reduceMotion) {
      el.textContent = finalText;
      return;
    }
    const chars = Array.from(finalText);
    const total = chars.length;
    const duration = 650;
    const start = performance.now();
    el._decoding = true;
    function randGlyph() {
      return DECODE_GLYPHS[Math.floor(Math.random() * DECODE_GLYPHS.length)];
    }
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      let out = "";
      for (let i = 0; i < total; i++) {
        const c = chars[i];
        if (c === "\n" || c === " " || FRAME_CHARS.indexOf(c) !== -1) {
          out += c;
        } else {
          const lockAt = (i / total) * 0.8 + 0.1;
          out += t >= lockAt ? c : randGlyph();
        }
      }
      el.textContent = out;
      if (t < 1) requestAnimationFrame(tick);
      else {
        el.textContent = finalText;
        el._decoding = false;
      }
    }
    requestAnimationFrame(tick);
  }

  const TXT =
    ".eyebrow,.display,.lead,.heading,.summary-label,.skills-sub," +
    ".list-year,.list-title,.list-sub,.tag,.project-title," +
    ".project-desc,.project-link,.lang-name,.lang-desc,.links a";

  function decodeSection(sec) {
    if (!sec) return;
    sec.querySelectorAll(TXT).forEach((el, i) => {
      setTimeout(() => playDecode(el), i * 45);
    });
  }

  function activate(name) {
    const idx = order.indexOf(name);
    if (idx === -1) return;
    current = idx;
    if (track) {
      track.style.transition = "";
      track.style.transform = "translateX(" + -idx * 100 + "%)";
    }
    navLinks.forEach((el) => {
      const on = el.dataset.nav === name;
      el.classList.toggle("is-active", on);
      if (on) el.scrollIntoView({ inline: "center", block: "nearest" });
    });
    sections.forEach((sec, i) => {
      const match = i === idx;
      sec.classList.toggle("is-active", match);
      if (match) sec.scrollTop = 0;
      if (typeof sec.inert !== "undefined") sec.inert = !match;
    });
    const activeSec = sections[idx];
    decodeSection(activeSec);
    if (pagerNum) {
      pagerNum.textContent =
        String(idx + 1).padStart(2, "0") + " / 0" + order.length;
    }
    if (pagerName) {
      pagerName.textContent = name.charAt(0).toUpperCase() + name.slice(1);
    }
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx === order.length - 1;
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      activate(link.dataset.nav);
    });
  });

  // ===== Swipe (pointer) =====
  if (track) {
    let startX = 0, startY = 0, dx = 0, dy = 0, dragging = false;
    const THRESHOLD = 50;
    track.addEventListener("pointerdown", (e) => {
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dy = 0;
      track.style.transition = "none";
    });
    track.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      dx = e.clientX - startX;
      dy = e.clientY - startY;
      if (Math.abs(dx) > Math.abs(dy) && track.clientWidth) {
        const pct = -current * 100 + (dx / track.clientWidth) * 100;
        track.style.transform = "translateX(" + pct + "%)";
      }
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      track.style.transition = "";
      const horizontal = Math.abs(dx) > Math.abs(dy);
      if (horizontal && dx <= -THRESHOLD && current < order.length - 1) {
        activate(order[current + 1]);
      } else if (horizontal && dx >= THRESHOLD && current > 0) {
        activate(order[current - 1]);
      } else {
        activate(order[current]);
      }
    }
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("pointerleave", endDrag);
  }

  // ===== Pager buttons =====
  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (current > 0) activate(order[current - 1]);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (current < order.length - 1) activate(order[current + 1]);
    });
  }

  // ===== Keyboard =====
  document.addEventListener("keydown", (e) => {
    const modalOpen = document.getElementById("pdf-modal");
    if (modalOpen && !modalOpen.hidden) return;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "l") {
      e.preventDefault();
      if (current < order.length - 1) activate(order[current + 1]);
    } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "h") {
      e.preventDefault();
      if (current > 0) activate(order[current - 1]);
    } else if (e.key >= "1" && e.key <= String(order.length)) {
      activate(order[parseInt(e.key, 10) - 1]);
    }
  });

  if ("IntersectionObserver" in window && sections.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) decodeSection(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    sections.forEach((s) => io.observe(s));
  }

  sections.forEach((s) => {
    let atTop = true;
    s.addEventListener("scroll", () => {
      if (atTop && s.scrollTop > 40) atTop = false;
      else if (!atTop && s.scrollTop < 4) {
        atTop = true;
        decodeSection(s);
      }
    });
  });

  activate(order[0]);

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ===== Theme toggle =====
  const root = document.documentElement;
  const toggle = document.getElementById("theme-toggle");
  const stored = localStorage.getItem("theme");
  const initial =
    stored || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  function applyTheme(theme) {
    if (theme === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    if (toggle) toggle.textContent = theme === "dark" ? "◑ light" : "◐ dark";
    window.dispatchEvent(new CustomEvent("themechange"));
  }

  applyTheme(initial);

  if (toggle) {
    toggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      localStorage.setItem("theme", next);
      applyTheme(next);
    });
  }

  // ===== Media modal (PDF + image) =====
  const modal = document.getElementById("pdf-modal");
  const frame = document.getElementById("pdf-frame");
  const img = document.getElementById("pdf-img");
  const closeBtn = document.getElementById("pdf-close");

  function openModal(src, type) {
    if (!modal) return;
    if (type === "img") {
      frame.hidden = true;
      img.hidden = false;
      img.src = src;
    } else {
      img.hidden = true;
      frame.hidden = false;
      frame.src = src;
    }
    modal.hidden = false;
  }

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    frame.src = "";
    img.src = "";
  }

  document.querySelectorAll(".tag[data-pdf], .tag[data-img]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.img) openModal(btn.dataset.img, "img");
      else if (btn.dataset.pdf) openModal(btn.dataset.pdf, "pdf");
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
})();
