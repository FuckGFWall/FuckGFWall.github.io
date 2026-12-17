import { LAND_ROWS } from "./globe-land.js";

// Rasterize a cropped globe, revealing more of the sphere on small screens.
const SIZE = 270;
const CENTER = 254;
const RADIUS = 216;
const MOBILE_CENTER = 220;
const MOBILE_RADIUS = 194;
const FULL_TURN = Math.PI * 2;
const TO_RADIANS = Math.PI / 180;
const AUTO_SPEED = FULL_TURN / 120000; // radians per millisecond
const COAST_MS = 340;
const MAX_LATITUDE = 65 * TO_RADIANS;
const INITIAL_LONGITUDE = 39;
const ENTRANCE_MS = 1900;
const VIEW_LATITUDE = 18 * TO_RADIANS;
const VIEW_TILT = -12 * TO_RADIANS;
const TILT_SIN = Math.sin(VIEW_TILT);
const TILT_COS = Math.cos(VIEW_TILT);

// Representative locations and routes for the illustration.
const LOCATIONS = {
  ANC: [-149.90, 61.22],
  HNL: [-157.86, 21.31],
  ORD: [-87.90, 41.98],
  YHZ: [-63.57, 44.65],
  KEF: [-22.60, 63.99],
  VVO: [131.89, 43.12],
  OVB: [82.93, 55.03],
  SEA: [-122.33, 47.61],
  SFO: [-122.42, 37.77],
  DFW: [-96.80, 32.78],
  MEX: [-99.13, 19.43],
  IAD: [-77.46, 38.95],
  MIA: [-80.19, 25.76],
  BOG: [-74.08, 4.71],
  SCL: [-70.67, -33.45],
  GRU: [-46.63, -23.55],
  EZE: [-58.38, -34.60],
  LHR: [-0.13, 51.51],
  MAD: [-3.70, 40.42],
  FRA: [8.68, 50.11],
  ARN: [18.07, 59.33],
  IST: [28.98, 41.01],
  LOS: [3.38, 6.52],
  CPT: [18.42, -33.92],
  NBO: [36.82, -1.29],
  DXB: [55.27, 25.20],
  BOM: [72.88, 19.08],
  DEL: [77.21, 28.61],
  SIN: [103.82, 1.35],
  HKG: [114.17, 22.32],
  ICN: [126.98, 37.57],
  NRT: [139.69, 35.68],
  SYD: [151.21, -33.87],
  AKL: [174.76, -36.85],
};
const LINKS = [
  ["NRT", "HNL"], ["HNL", "SFO"], ["VVO", "ANC"], ["ANC", "SEA"],
  ["SFO", "ORD"], ["ORD", "YHZ"], ["YHZ", "MAD"], ["YHZ", "KEF"],
  ["KEF", "LHR"], ["KEF", "ARN"], ["ARN", "OVB"], ["OVB", "VVO"],
  ["OVB", "DEL"], ["VVO", "NRT"], ["SFO", "DFW"], ["SFO", "NRT"], ["DFW", "MEX"],
  ["IAD", "LHR"], ["IAD", "MIA"], ["MIA", "BOG"], ["MIA", "GRU"],
  ["BOG", "SCL"], ["GRU", "EZE"], ["GRU", "CPT"], ["CPT", "NBO"],
  ["LHR", "MAD"], ["LHR", "FRA"], ["LHR", "ARN"], ["MAD", "LOS"],
  ["FRA", "IST"], ["IST", "DXB"], ["NBO", "DXB"], ["DXB", "BOM"],
  ["BOM", "DEL"], ["BOM", "SIN"], ["SIN", "HKG"], ["SIN", "SYD"],
  ["LHR", "DXB"], ["FRA", "DEL"], ["IST", "BOM"],
  ["HKG", "NRT"], ["ICN", "NRT"], ["SYD", "AKL"],
];
const DOT_SPACING = 0.75;

function toSphere([longitude, latitude]) {
  const lon = longitude * TO_RADIANS;
  const lat = latitude * TO_RADIANS;
  const latitudeRadius = Math.cos(lat);
  return [latitudeRadius * Math.sin(lon), Math.sin(lat), latitudeRadius * Math.cos(lon)];
}

function makeRoute(start, end, index) {
  const dot = start[0] * end[0] + start[1] * end[1] + start[2] * end[2];
  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  const arcHeight = Math.min(0.14, angle * 0.19);
  const arcSteps = 48;
  const sinAngle = Math.sin(angle);
  // Great-circle interpolation keeps each line attached to both endpoints.
  const points = Array.from({ length: arcSteps + 1 }, (_, step) => {
    const t = step / arcSteps;
    const from = Math.sin((1 - t) * angle) / sinAngle;
    const to = Math.sin(t * angle) / sinAngle;
    const elevation = 1 + Math.sin(t * Math.PI) * arcHeight;
    return start.map((component, axis) => (component * from + end[axis] * to) * elevation);
  });
  return { points, duration: 2100 + angle * 1600, phase: (index * 0.37) % 1 };
}

// Space the dots evenly around each parallel as it narrows toward the poles.
const land = [];
for (const [latitude, ...bounds] of LAND_ROWS) {
  const spacing = 360 / Math.round(360 / DOT_SPACING * Math.cos(latitude * TO_RADIANS));
  const offset = (latitude / DOT_SPACING) % 2 ? 0.5 : 0;
  for (let i = 0; i < bounds.length; i += 2) {
    const first = Math.ceil(bounds[i] / spacing - offset) + offset;
    for (let column = first; column * spacing < bounds[i + 1]; column++) {
      land.push(toSphere([column * spacing, latitude]));
    }
  }
}
const sites = Object.fromEntries(Object.entries(LOCATIONS).map(([name, coordinates]) => [name, toSphere(coordinates)]));
const sitePoints = Object.values(sites);
const routes = LINKS.map(([from, to], index) => makeRoute(sites[from], sites[to], index));

const grid = [
  ...[-60, -30, 0, 30, 60].map((latitude) =>
    Array.from({ length: 121 }, (_, i) => toSphere([i * 3 - 180, latitude]))),
  ...[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((longitude) =>
    Array.from({ length: 61 }, (_, i) => toSphere([longitude, i * 3 - 90]))),
];

function paintBackdrop(context, center, radius) {
  const ratio = radius / RADIUS;
  const coord = (value) => center + (value - CENTER) * ratio;
  const surface = context.createRadialGradient(
    coord(92), coord(69), 0, coord(113), coord(96), 235 * ratio
  );
  surface.addColorStop(0, "#ffac42");
  surface.addColorStop(0.45, "#ff7b1b");
  surface.addColorStop(1, "#e94409");
  context.fillStyle = surface;
  context.beginPath();
  context.arc(center, center, radius, 0, FULL_TURN);
  context.fill();
}

function createRenderer(canvas, context, backdrop, backdropContext) {
  let longitudeSin = 0;
  let longitudeCos = 1;
  let latitudeSin = 0;
  let latitudeCos = 1;
  // Reuse projection buffers throughout the frame.
  const screen = { x: 0, y: 0, depth: 0 };
  let landColor;
  let strokeScale = 1;
  let center = CENTER;
  let radius = RADIUS;

  function project([x, y, z]) {
    const horizontal = x * longitudeCos - z * longitudeSin;
    const forward = x * longitudeSin + z * longitudeCos;
    const vertical = y * latitudeCos - forward * latitudeSin;
    screen.depth = y * latitudeSin + forward * latitudeCos;
    screen.x = center + radius * (horizontal * TILT_COS - vertical * TILT_SIN);
    screen.y = center - radius * (horizontal * TILT_SIN + vertical * TILT_COS);
  }

  function strokePath(points) {
    let penDown = false;
    for (const point of points) {
      project(point);
      if (screen.depth > 0) {
        if (penDown) context.lineTo(screen.x, screen.y);
        else context.moveTo(screen.x, screen.y);
        penDown = true;
      } else {
        // Reopen the path only when the globe no longer occludes it.
        penDown = false;
      }
    }
  }

  function drawLand() {
    const dots = new Path2D();
    for (const point of land) {
      project(point);
      if (screen.depth <= 0.025 || screen.x > SIZE + 1 || screen.y > SIZE + 1) continue;
      const radius = 0.18 + screen.depth * 0.42;
      dots.moveTo(screen.x + radius, screen.y);
      dots.arc(screen.x, screen.y, radius, 0, FULL_TURN);
    }
    context.fillStyle = landColor;
    context.fill(dots);
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, FULL_TURN);
    context.fill();
  }

  function drawRoute({ points, duration, phase }, time) {
    project(points[0]);
    const startDepth = screen.depth;
    project(points[points.length - 1]);
    // Fade the whole route at the horizon to avoid detached arcs behind the globe.
    const visibility = Math.min(1, startDepth * 6, screen.depth * 6);
    if (visibility <= 0) return;

    context.globalAlpha = visibility;
    context.strokeStyle = "#fff1d597";
    context.lineWidth = 0.43 * strokeScale;
    context.beginPath();
    strokePath(points);
    context.stroke();

    // Move both ends continuously between samples, with a short pause between passes.
    const progress = ((time / duration + phase) % 1) * 1.5;
    const trailLength = 0.26;
    const last = points.length - 1;
    const head = Math.min(1, progress) * last;
    const tail = Math.max(0, progress - trailLength) * last;
    if (tail >= head) return;

    projectSample(points, tail);
    const x = screen.x;
    const y = screen.y;
    context.beginPath();
    context.moveTo(x, y);
    for (let i = Math.floor(tail) + 1; i < head; i++) {
      project(points[i]);
      context.lineTo(screen.x, screen.y);
    }
    projectSample(points, head);
    context.lineTo(screen.x, screen.y);
    const beam = context.createLinearGradient(x, y, screen.x, screen.y);
    beam.addColorStop(0, "#ffdf8e00");
    beam.addColorStop(0.6, "#ffe99b");
    beam.addColorStop(1, "#ffffff");
    context.strokeStyle = beam;
    context.lineWidth = 0.94 * strokeScale;
    context.stroke();
    const fade = Math.min(1, progress * 14, (1 + trailLength - progress) * 14);
    context.globalAlpha = visibility * fade;
    circle(screen.x, screen.y, 1.2 * strokeScale, "#ffb039");
    circle(screen.x, screen.y, 0.62 * strokeScale, "#ffffff");
  }

  function projectSample(points, step) {
    const index = Math.min(Math.floor(step), points.length - 2);
    const fraction = step - index;
    project(points[index]);
    const { x, y } = screen;
    project(points[index + 1]);
    screen.x = x + (screen.x - x) * fraction;
    screen.y = y + (screen.y - y) * fraction;
  }

  function drawSite(point) {
    project(point);
    if (screen.depth <= 0) return;
    context.globalAlpha = Math.min(1, screen.depth * 6);
    circle(screen.x, screen.y, 2.65, "#ff7623");
    circle(screen.x, screen.y, 1.85, "#fff9e9");
  }

  function render(time, longitude, latitude) {
    longitudeSin = Math.sin(longitude);
    longitudeCos = Math.cos(longitude);
    latitudeSin = Math.sin(latitude);
    latitudeCos = Math.cos(latitude);

    context.globalAlpha = 1;
    context.clearRect(0, 0, SIZE, SIZE);
    context.drawImage(backdrop, 0, 0, SIZE, SIZE);
    context.strokeStyle = "#fff0be35";
    context.lineWidth = 0.26;
    context.beginPath();
    grid.forEach((line) => strokePath(line));
    context.stroke();
    drawLand();

    routes.forEach((route) => drawRoute(route, time));
    sitePoints.forEach(drawSite);
  }

  return {
    render,
    resize(width, nextCenter, nextRadius) {
      center = nextCenter;
      radius = nextRadius;
      strokeScale = Math.max(1, 640 / width);
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.min(1800, Math.max(1, Math.round(width * pixelRatio)));
      canvas.width = canvas.height = backdrop.width = backdrop.height = pixels;
      const scale = pixels / SIZE;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      backdropContext.setTransform(scale, 0, 0, scale, 0, 0);
      context.lineCap = "round";
      context.lineJoin = "round";
      paintBackdrop(backdropContext, center, radius);
      landColor = context.createRadialGradient(center, center, 0, center, center, radius);
      landColor.addColorStop(0, "#fff2d5");
      landColor.addColorStop(0.8, "#ffdfaa");
      landColor.addColorStop(1, "#ffc377");
    },
  };
}

export function initNetworkGlobe() {
  const canvas = document.querySelector("#network-globe");
  const visual = canvas?.parentElement;
  const fallback = visual?.querySelector("[data-globe-fallback]");
  if (!canvas || !visual || !fallback || !("Path2D" in window)) return;

  const backdrop = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const backdropContext = backdrop.getContext("2d");
  if (!context || !backdropContext) return;

  const renderer = createRenderer(canvas, context, backdrop, backdropContext);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobileLayout = window.matchMedia("(max-width: 760px)");
  let globeRadius = RADIUS;
  let visible = !("IntersectionObserver" in window);
  let frame = null;
  let previousTime = null;
  let reduced = reducedMotion.matches;
  let elapsed = reduced ? ENTRANCE_MS : 0;
  let longitude = INITIAL_LONGITUDE * TO_RADIANS;
  let latitude = VIEW_LATITUDE;
  let spin = AUTO_SPEED;
  let tilt = 0;
  let drag = null;

  function entranceOffset() {
    return 82 * TO_RADIANS * (1 - Math.min(1, elapsed / ENTRANCE_MS)) ** 4;
  }

  function draw() {
    renderer.render(elapsed, longitude - entranceOffset(), latitude);
  }

  function rotate(dx, dy) {
    longitude = (longitude + dx) % FULL_TURN;
    latitude = Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude + dy));
  }

  function animate(now) {
    const dt = previousTime === null ? 0 : Math.min(now - previousTime, 50);
    previousTime = now;
    elapsed += dt;
    if (!drag || drag.waitingForSwipe) {
      // Integrate exponential decay so the glide is consistent across refresh rates.
      const decay = Math.exp(-dt / COAST_MS);
      const glide = COAST_MS * (1 - decay);
      rotate(AUTO_SPEED * dt + (spin - AUTO_SPEED) * glide, tilt * glide);
      spin = AUTO_SPEED + (spin - AUTO_SPEED) * decay;
      tilt *= decay;
    }
    draw();
    frame = requestAnimationFrame(animate);
  }

  // Keep the hit area on the sphere, leaving the rest of the hero available to scroll.
  const surface = document.createElement("div");
  surface.className = "globe-drag";
  visual.append(surface);

  // Track touch separately: native vertical scrolling may cancel Pointer Events
  // even while the finger is still moving horizontally across the globe.
  const hasTouchEvents = "ontouchstart" in window;

  function grab() {
    // Grab the current orientation even if the entrance is still in progress.
    longitude -= entranceOffset();
    elapsed = Math.max(elapsed, ENTRANCE_MS);
    spin = 0;
    tilt = 0;
    surface.classList.add("is-dragging");
  }

  function beginDrag(id, x, y, time, touch) {
    if (drag) return;
    drag = {
      id, touch, x, y, time,
      waitingForSwipe: touch,
      sensitivity: 1.6 * SIZE / (Math.max(1, surface.clientWidth) * globeRadius),
    };
    if (!touch) grab();
  }

  function moveDrag(id, x, y, time, touch) {
    if (!drag || id !== drag.id || touch !== drag.touch) return;
    if (drag.waitingForSwipe) {
      const horizontal = Math.abs(x - drag.x);
      const vertical = Math.abs(y - drag.y);
      // Ignore ordinary vertical scrolling but allow diagonal swipes to
      // rotate the globe while the browser scrolls the page.
      if (horizontal < 4 || horizontal < vertical * 0.35) return;
      drag.waitingForSwipe = false;
      grab();
    }
    const dx = (drag.x - x) * drag.sensitivity;
    const dy = (y - drag.y) * drag.sensitivity;
    const dt = Math.max(1, time - drag.time);
    const weight = 1 - Math.exp(-dt / 50);
    rotate(dx, dy);
    spin += (dx / dt - spin) * weight;
    tilt += (dy / dt - tilt) * weight;
    drag.x = x;
    drag.y = y;
    drag.time = time;
    if (reduced) draw();
  }

  function releaseDrag(id, time, touch, stop = false) {
    if (!drag || id !== drag.id || touch !== drag.touch) return;
    if (!drag.waitingForSwipe) {
      // A scroll takeover is not a deliberate stop. Keep the last measured
      // velocity on cancellation, with the same hold decay and speed cap.
      const momentum = !reduced && !stop
        ? Math.exp(-Math.max(0, time - drag.time) / 65) : 0;
      const limit = Math.max(1, Math.hypot(spin, tilt) / 0.0035);
      spin *= momentum / limit;
      tilt *= momentum / limit;
    }
    drag = null;
    surface.classList.remove("is-dragging");
  }

  surface.addEventListener("pointerdown", (event) => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    if (hasTouchEvents && event.pointerType === "touch") return;
    surface.setPointerCapture(event.pointerId);
    beginDrag(event.pointerId, event.clientX, event.clientY, event.timeStamp, event.pointerType === "touch");
  });

  surface.addEventListener("pointermove", (event) => {
    if (hasTouchEvents && event.pointerType === "touch") return;
    moveDrag(event.pointerId, event.clientX, event.clientY, event.timeStamp, event.pointerType === "touch");
  });

  function releasePointer(event) {
    if (hasTouchEvents && event.pointerType === "touch") return;
    releaseDrag(event.pointerId, event.timeStamp, event.pointerType === "touch");
  }

  surface.addEventListener("pointerup", releasePointer);
  surface.addEventListener("pointercancel", releasePointer);
  surface.addEventListener("lostpointercapture", releasePointer);

  if (hasTouchEvents) {
    const passive = { passive: true };
    surface.addEventListener("touchstart", (event) => {
      if (event.touches.length !== 1) {
        if (drag?.touch) releaseDrag(drag.id, event.timeStamp, true, true);
        return;
      }
      const touch = event.changedTouches[0];
      if (touch) beginDrag(touch.identifier, touch.clientX, touch.clientY, event.timeStamp, true);
    }, passive);

    surface.addEventListener("touchmove", (event) => {
      if (!drag?.touch) return;
      if (event.touches.length !== 1) {
        releaseDrag(drag.id, event.timeStamp, true, true);
        return;
      }
      for (const touch of event.changedTouches) {
        if (touch.identifier === drag.id) {
          moveDrag(touch.identifier, touch.clientX, touch.clientY, event.timeStamp, true);
          break;
        }
      }
    }, passive);

    function releaseTouch(event) {
      if (!drag?.touch) return;
      for (const touch of event.changedTouches) {
        if (touch.identifier === drag.id) {
          releaseDrag(touch.identifier, event.timeStamp, true);
          break;
        }
      }
    }

    surface.addEventListener("touchend", releaseTouch, passive);
    surface.addEventListener("touchcancel", releaseTouch, passive);
  }

  function updatePlayback() {
    const playing = !canvas.hidden && visible && !reduced && !document.hidden;
    if (playing && frame === null) frame = requestAnimationFrame(animate);
    if (!playing && frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
      previousTime = null;
    }
  }

  function resize() {
    const { width, height } = visual.getBoundingClientRect();
    if (!width || !height) return;
    const center = mobileLayout.matches ? MOBILE_CENTER : CENTER;
    globeRadius = mobileLayout.matches ? MOBILE_RADIUS : RADIUS;
    const centerPercent = center / SIZE * 100;
    surface.style.clipPath = `circle(${globeRadius / SIZE * 100}% at ${centerPercent}% ${centerPercent}%)`;
    renderer.resize(width, center, globeRadius);
    draw();
    if (canvas.hidden) {
      canvas.hidden = false;
      fallback.hidden = true;
      updatePlayback();
    }
  }

  resize();

  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(visual);
  else window.addEventListener("resize", resize);
  mobileLayout.addEventListener("change", resize);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }).observe(visual);
  }
  reducedMotion.addEventListener("change", (event) => {
    reduced = event.matches;
    spin = AUTO_SPEED;
    tilt = 0;
    elapsed = Math.max(elapsed, ENTRANCE_MS);
    draw();
    updatePlayback();
  });
  document.addEventListener("visibilitychange", updatePlayback);
}
