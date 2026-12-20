"use strict";

const root = document.documentElement;

// Theme toggle (the initial theme is set by the inline script in <head>)
const themeToggle = document.querySelector("[data-theme-toggle]");
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

function readStoredTheme() {
  try {
    return localStorage.getItem("theme");
  } catch (e) {
    return null;
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.title = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  themeToggle.setAttribute("aria-label", themeToggle.title);
  themeColor.content = getComputedStyle(root).getPropertyValue("--bg").trim();
}

applyTheme(root.dataset.theme === "dark" ? "dark" : "light");

themeToggle.addEventListener("click", function () {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem("theme", next);
  } catch (e) {}
});

systemDark.addEventListener("change", function (event) {
  if (!readStoredTheme()) applyTheme(event.matches ? "dark" : "light");
});

// Nav border once the page is scrolled
const nav = document.querySelector("[data-nav]");

function updateNav() {
  nav.classList.toggle("is-stuck", window.scrollY > 8);
}

updateNav();
window.addEventListener("scroll", updateNav, { passive: true });

// Mobile menu (the button stays hidden until this script runs)
const menuToggle = document.querySelector("[data-menu-toggle]");

if (menuToggle) {
  const setMenu = function (open) {
    nav.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };

  menuToggle.hidden = false;
  menuToggle.addEventListener("click", function () {
    setMenu(!nav.classList.contains("is-open"));
  });

  document.addEventListener("click", function (event) {
    const outside = !nav.contains(event.target);
    const onLink = event.target.closest(".nav__links a");
    if (outside || onLink) setMenu(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      menuToggle.focus();
    }
  });
}

// Contact form: the site has no server, so hand the message to the visitor's email app
const contactForm = document.querySelector("[data-contact-form]");

if (contactForm) {
  contactForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = new FormData(contactForm);
    const field = function (name) {
      return String(data.get(name) || "").trim();
    };
    const lines = [field("body"), "", "Name: " + field("name"), "Email: " + field("email")];
    if (field("mobile")) lines.push("Mobile: " + field("mobile"));
    window.location.href =
      contactForm.getAttribute("action") +
      "?subject=" +
      encodeURIComponent(field("subject")) +
      "&body=" +
      encodeURIComponent(lines.join("\r\n"));
  });
}

// Home: a live sorting visualiser, echoing the Algorithms Visualizer project
const sorter = document.querySelector("[data-sorter]");

function createPortraitField(hero) {
  const portrait = hero.querySelector(".hero__portrait");
  const canvas = hero.querySelector(".hero__field");
  const context = canvas.getContext("2d");
  if (!context) return function () {};

  let grid;
  let right;
  let strands;
  let phase = 0;
  let tension = 0.55;
  let pointer = 0;
  let drift = 0;

  function draw() {
    context.save();
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.restore();
    context.fillStyle = "rgba(128, 128, 132, 0.32)";
    context.fill(grid);

    const lift = 36 * Math.sin(phase) + drift;
    const spread = 85 * tension + 25 * Math.cos(phase);
    const peak = 478 + spread * 0.6;
    const span = right - peak;
    context.strokeStyle = "#ed3341";
    context.lineWidth = strands === 24 ? 2.4 : 1.55;
    for (let index = 0; index < strands; index++) {
      const fraction = index / (strands - 1);
      const bend = -186 + 144 * fraction + 0.25 * lift;
      const crest = 66 + 192 * fraction + 0.45 * lift;
      context.beginPath();
      context.moveTo(351, 334 + 86 * fraction);
      context.bezierCurveTo(113, 241 + 270 * fraction, bend, 76 + 235 * fraction + lift, bend, 328 + spread);
      context.bezierCurveTo(bend, 614 - 142 * fraction, 117, 650 - 160 * fraction, 293, 366 + lift);
      context.bezierCurveTo(391, 208 + lift, 344 + spread, crest, peak, crest);
      context.bezierCurveTo(peak + span * 0.48, crest, right - span * 0.36, 553 - 411 * fraction, right + 2, 392 - 218 * fraction + lift);
      context.stroke();
    }
  }

  function resize() {
    const density = Math.min(window.devicePixelRatio, 2);
    const scale = portrait.offsetWidth / 580;
    strands = portrait.offsetWidth < 300 ? 24 : 44;
    canvas.width = Math.round(canvas.clientWidth * density);
    canvas.height = Math.round(canvas.clientHeight * density);
    context.scale(density, density);
    context.translate(portrait.offsetLeft, portrait.offsetTop);
    context.scale(scale, scale);
    right = (canvas.clientWidth - portrait.offsetLeft) / scale;
    grid = new Path2D();
    for (let column = -225; column < right; column += 30) {
      for (let row = 20; row < 640; row += 30) grid.rect(column, row, 2, 2);
    }
    for (const column of [-135, 585]) {
      for (const row of [80, 560]) {
        grid.rect(column - 8, row, 17, 1.5);
        grid.rect(column, row - 8, 1.5, 17);
      }
    }
    draw();
  }

  hero.addEventListener("pointermove", function (event) {
    pointer = (event.clientX / hero.clientWidth - 0.5) * 120;
  });
  hero.addEventListener("pointerleave", function () { pointer = 0; });
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(hero);
  observer.observe(portrait);

  return function (values, playing) {
    const distance = values.reduce((total, value, index) => total + Math.abs(value - index - 1), 0);
    const disorder = (2 * distance) / (values.length * values.length);
    tension += (disorder - tension) * (playing ? 0.08 : 1);
    drift += (pointer - drift) * 0.1;
    if (playing) phase += 0.018;
    draw();
  };
}

if (sorter) {
  const hero = sorter.closest(".hero");
  const updateField = createPortraitField(hero);
  const barsEl = sorter.querySelector("[data-sorter-bars]");
  const algoEl = sorter.querySelector("[data-sorter-algo]");
  const statsEl = sorter.querySelector("[data-sorter-stats]");
  const playBtn = sorter.querySelector("[data-sorter-play]");
  const shuffleBtn = sorter.querySelector("[data-sorter-shuffle]");
  const COUNT = 24;
  const STEP_MS = 30;
  const DONE_MS = 1800;

  let values = [];
  let steps = null;
  let algoIndex = -1;
  let comparisons = 0;
  let writes = 0;
  let finished = false;
  let timer = null;
  let visible = true;
  // People who ask for reduced motion get a paused chart and can press Play
  let playing = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Each algorithm yields the bar indexes it has just touched, one step at a time
  const compare = function (i, j) {
    comparisons++;
    return [i, j];
  };

  const swap = function (i, j) {
    const held = values[i];
    values[i] = values[j];
    values[j] = held;
    writes += 2;
    return [i, j];
  };

  const write = function (i, value) {
    values[i] = value;
    writes++;
    return [i];
  };

  function* quickSort(lo, hi) {
    if (lo >= hi) return;
    let boundary = lo;
    for (let i = lo; i < hi; i++) {
      yield compare(i, hi);
      if (values[i] < values[hi]) {
        if (i !== boundary) yield swap(i, boundary);
        boundary++;
      }
    }
    if (boundary !== hi) yield swap(boundary, hi);
    yield* quickSort(lo, boundary - 1);
    yield* quickSort(boundary + 1, hi);
  }

  function* mergeSort(lo, hi) {
    if (lo >= hi) return;
    const mid = Math.floor((lo + hi) / 2);
    yield* mergeSort(lo, mid);
    yield* mergeSort(mid + 1, hi);
    const merged = [];
    let i = lo;
    let j = mid + 1;
    while (i <= mid && j <= hi) {
      yield compare(i, j);
      merged.push(values[i] <= values[j] ? values[i++] : values[j++]);
    }
    while (i <= mid) merged.push(values[i++]);
    while (j <= hi) merged.push(values[j++]);
    for (let k = 0; k < merged.length; k++) yield write(lo + k, merged[k]);
  }

  function* insertionSort() {
    for (let i = 1; i < COUNT; i++) {
      for (let j = i; j > 0; j--) {
        yield compare(j - 1, j);
        if (values[j - 1] <= values[j]) break;
        yield swap(j - 1, j);
      }
    }
  }

  function* selectionSort() {
    for (let i = 0; i < COUNT - 1; i++) {
      let min = i;
      for (let j = i + 1; j < COUNT; j++) {
        yield compare(min, j);
        if (values[j] < values[min]) min = j;
      }
      if (min !== i) yield swap(i, min);
    }
  }

  function* bubbleSort() {
    for (let end = COUNT - 1; end > 0; end--) {
      for (let i = 0; i < end; i++) {
        yield compare(i, i + 1);
        if (values[i] > values[i + 1]) yield swap(i, i + 1);
      }
    }
  }

  const algorithms = [
    { name: "Quick Sort", run: quickSort },
    { name: "Merge Sort", run: mergeSort },
    { name: "Insertion Sort", run: insertionSort },
    { name: "Selection Sort", run: selectionSort },
    { name: "Bubble Sort", run: bubbleSort },
  ];

  const bars = [];
  for (let i = 0; i < COUNT; i++) {
    bars.push(barsEl.appendChild(document.createElement("span")));
  }

  function render(active) {
    updateField(values, playing);
    bars.forEach(function (bar, i) {
      bar.style.height = (values[i] / COUNT) * 100 + "%";
      bar.classList.toggle("is-active", active.indexOf(i) !== -1);
    });
    statsEl.textContent = comparisons + " comparisons \u00b7 " + writes + " writes";
  }

  function start() {
    algoIndex = (algoIndex + 1) % algorithms.length;
    values = [];
    for (let value = 1; value <= COUNT; value++) values.push(value);
    for (let i = COUNT - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const held = values[i];
      values[i] = values[j];
      values[j] = held;
    }
    comparisons = 0;
    writes = 0;
    finished = false;
    steps = algorithms[algoIndex].run(0, COUNT - 1);
    algoEl.textContent = algorithms[algoIndex].name;
    barsEl.classList.remove("is-done");
    render([]);
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = playing && visible ? setTimeout(advance, delay) : null;
  }

  function advance() {
    if (finished) start();
    const step = steps.next();
    if (step.done) {
      finished = true;
      barsEl.classList.add("is-done");
      render([]);
    } else {
      render(step.value);
    }
    schedule(step.done ? DONE_MS : STEP_MS);
  }

  function updatePlayback() {
    playBtn.title = playing ? "Pause animation" : "Play animation";
    playBtn.setAttribute("aria-label", playBtn.title);
    playBtn.querySelector("use").setAttribute("href", playing ? "#i-pause" : "#i-play");
  }

  playBtn.addEventListener("click", function () {
    playing = !playing;
    updatePlayback();
    schedule(STEP_MS);
  });

  shuffleBtn.addEventListener("click", function () {
    start();
    schedule(STEP_MS);
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      schedule(STEP_MS);
    }).observe(hero);
  }

  sorter.hidden = false;
  updatePlayback();
  start();
  schedule(STEP_MS);
}

if ("IntersectionObserver" in window) {
  // Highlight the nav link of the section crossing the middle of the viewport
  const navLinks = new Map();
  document.querySelectorAll('.nav__links a[href^="#"]').forEach(function (link) {
    const section = document.querySelector(link.getAttribute("href"));
    if (section) navLinks.set(section, link);
  });

  const spy = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        const link = navLinks.get(entry.target);
        if (entry.isIntersecting) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    },
    { rootMargin: "-45% 0px -55% 0px" }
  );
  navLinks.forEach(function (link, section) {
    spy.observe(section);
  });
}
