import { LAND_ROWS } from "./globe-land.js";

// Only rasterize the upper-left quadrant plus room for the atmosphere and arcs.
const SIZE = 270;
const CENTER = 254;
const RADIUS = 216;
const FULL_TURN = Math.PI * 2;
const TO_RADIANS = Math.PI / 180;
const ROTATION_MS = 108000;
const INITIAL_LONGITUDE = 59;
const ENTRANCE_MS = 1900;
const VIEW_LATITUDE = 18 * TO_RADIANS;
const VIEW_TILT = -12 * TO_RADIANS;
const VIEW_SIN = Math.sin(VIEW_LATITUDE);
const VIEW_COS = Math.cos(VIEW_LATITUDE);
const TILT_SIN = Math.sin(VIEW_TILT);
const TILT_COS = Math.cos(VIEW_TILT);

// Representative locations and routes for the illustration.
const LOCATIONS = {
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
  ["SEA", "IAD"], ["SFO", "DFW"], ["SFO", "NRT"], ["DFW", "MEX"],
  ["IAD", "LHR"], ["IAD", "MIA"], ["MIA", "BOG"], ["MIA", "GRU"],
  ["BOG", "SCL"], ["GRU", "EZE"], ["GRU", "CPT"], ["CPT", "NBO"],
  ["LHR", "MAD"], ["LHR", "FRA"], ["LHR", "ARN"], ["MAD", "LOS"],
  ["FRA", "IST"], ["IST", "DXB"], ["NBO", "DXB"], ["DXB", "BOM"],
  ["BOM", "DEL"], ["BOM", "SIN"], ["SIN", "HKG"], ["SIN", "SYD"],
  ["LHR", "DXB"], ["FRA", "DEL"], ["ARN", "ICN"], ["IST", "BOM"],
  ["HKG", "NRT"], ["ICN", "NRT"], ["SYD", "AKL"],
];
const LAND_COLORS = ["#ffdb9466", "#ffe4a999", "#ffe7b4c7", "#ffe7bbeb", "#ffedcd"];

function toSphere([longitude, latitude]) {
  const lon = longitude * TO_RADIANS;
  const lat = latitude * TO_RADIANS;
  const latitudeRadius = Math.cos(lat);
  return [latitudeRadius * Math.sin(lon), Math.sin(lat), latitudeRadius * Math.cos(lon)];
}

function makeRoute(start, end, index) {
  const dot = start[0] * end[0] + start[1] * end[1] + start[2] * end[2];
  const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
  const arcHeight = 0.04 + angle * 0.10;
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
  return { points, duration: 2600 + angle * 2100, phase: (index * 0.37) % 1 };
}

// Space the dots evenly around each parallel as it narrows toward the poles.
const land = [];
for (const [latitude, ...bounds] of LAND_ROWS) {
  const spacing = 360 / Math.round(360 * Math.cos(latitude * TO_RADIANS));
  for (let i = 0; i < bounds.length; i += 2) {
    const first = Math.ceil(bounds[i] / spacing);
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

function paintBackdrop(context) {
  const surface = context.createRadialGradient(CENTER, CENTER, 0, CENTER, CENTER, CENTER);
  surface.addColorStop(0, "#46151c");
  surface.addColorStop(0.45, "#842517");
  surface.addColorStop(0.72, "#e5581c");
  surface.addColorStop(0.815, "#ff993d");
  surface.addColorStop(0.844, "#ffe691");
  surface.addColorStop(RADIUS / CENTER, "#fffbe0");
  surface.addColorStop(0.855, "#fff7cbad");
  surface.addColorStop(0.89, "#ffb63950");
  surface.addColorStop(1, "#ff8a2100");
  context.fillStyle = surface;
  context.fillRect(0, 0, SIZE, SIZE);
}

function createRenderer(canvas, context, backdrop, backdropContext) {
  let longitudeSin = 0;
  let longitudeCos = 1;
  // Reuse projection buffers throughout the frame.
  const screen = { x: 0, y: 0, depth: 0, outside: false };
  const pulsePoint = [0, 0, 0];

  function project([x, y, z]) {
    const horizontal = x * longitudeCos - z * longitudeSin;
    const forward = x * longitudeSin + z * longitudeCos;
    const vertical = y * VIEW_COS - forward * VIEW_SIN;
    screen.depth = y * VIEW_SIN + forward * VIEW_COS;
    screen.x = CENTER + RADIUS * (horizontal * TILT_COS - vertical * TILT_SIN);
    screen.y = CENTER - RADIUS * (horizontal * TILT_SIN + vertical * TILT_COS);
    screen.outside = horizontal * horizontal + vertical * vertical > 1;
  }

  function strokePath(points, raised = false) {
    let penDown = false;
    for (const point of points) {
      project(point);
      if (screen.depth > 0 || (raised && screen.outside)) {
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
    const paths = LAND_COLORS.map(() => new Path2D());
    for (const point of land) {
      project(point);
      if (screen.depth <= 0.015 || screen.x > SIZE + 1 || screen.y > SIZE + 1) continue;
      const shade = Math.min(paths.length - 1, Math.floor(screen.depth * paths.length));
      const dotRadius = 0.39 + screen.depth * 0.32;
      paths[shade].moveTo(screen.x + dotRadius, screen.y);
      paths[shade].arc(screen.x, screen.y, dotRadius, 0, FULL_TURN);
    }
    paths.forEach((path, index) => {
      context.fillStyle = LAND_COLORS[index];
      context.fill(path);
    });
  }

  function circle(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, FULL_TURN);
    context.fill();
  }

  function drawSignal(route, time) {
    const travel = (time / route.duration + route.phase) % 1;
    const step = travel * (route.points.length - 1);
    const segment = Math.floor(step);
    const blend = step - segment;
    const start = route.points[segment];
    const end = route.points[segment + 1];
    for (let axis = 0; axis < 3; axis++) {
      pulsePoint[axis] = start[axis] + (end[axis] - start[axis]) * blend;
    }
    project(pulsePoint);
    if (screen.depth <= 0 && !screen.outside) return;

    const opacity = Math.min(1, travel * 12, (1 - travel) * 12);
    const { x, y } = screen;
    context.strokeStyle = "#ffc78e";
    context.globalAlpha = opacity * 0.8;
    context.lineWidth = 0.78;
    context.beginPath();
    context.moveTo(x, y);
    for (let i = segment; i >= Math.max(0, segment - 3); i--) {
      project(route.points[i]);
      if (screen.depth <= 0 && !screen.outside) break;
      context.lineTo(screen.x, screen.y);
    }
    context.stroke();
    context.globalAlpha = opacity * 0.17;
    circle(x, y, 5.3, "#ff9f54");
    context.globalAlpha = opacity;
    circle(x, y, 1.85, "#fff2d9");
  }

  function drawSite(point, index, time) {
    project(point);
    if (screen.depth <= 0.015) return;

    const { x, y, depth } = screen;
    const visibility = Math.min(1, depth * 5);
    const phase = (time / (2900 + (index % 5) * 270) + index * 0.41) % 1;
    const intensity = ((1 - Math.cos(phase * FULL_TURN)) / 2) ** 3;
    context.globalAlpha = visibility * (0.10 + intensity * 0.16);
    circle(x, y, 5.4 + intensity * 3.2, "#ff8b3c");
    context.globalAlpha = visibility * (0.62 + intensity * 0.38);
    circle(x, y, 2 + intensity * 1.25, "#ffab63");
    circle(x, y, 0.9 + intensity * 0.45, "#fff1d9");
  }

  function render(time, entrance) {
    const longitude = (INITIAL_LONGITUDE - 82 * (1 - entrance) ** 4) * TO_RADIANS
      + (time % ROTATION_MS) / ROTATION_MS * FULL_TURN;
    longitudeSin = Math.sin(longitude);
    longitudeCos = Math.cos(longitude);

    context.globalAlpha = 1;
    context.clearRect(0, 0, SIZE, SIZE);
    context.drawImage(backdrop, 0, 0, SIZE, SIZE);
    context.strokeStyle = "#ffcf9138";
    context.lineWidth = 0.26;
    context.beginPath();
    grid.forEach((line) => strokePath(line));
    context.stroke();
    drawLand();

    context.strokeStyle = "#fff0b9";
    context.globalAlpha = 0.5;
    context.lineWidth = 0.46;
    context.beginPath();
    routes.forEach(({ points }) => strokePath(points, true));
    context.stroke();

    routes.forEach((route) => drawSignal(route, time));
    sitePoints.forEach((point, index) => drawSite(point, index, time));
  }

  return {
    render,
    resize(width) {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const pixels = Math.min(1800, Math.max(1, Math.round(width * pixelRatio)));
      canvas.width = canvas.height = backdrop.width = backdrop.height = pixels;
      const scale = pixels / SIZE;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      backdropContext.setTransform(scale, 0, 0, scale, 0, 0);
      context.lineCap = "round";
      context.lineJoin = "round";
      paintBackdrop(backdropContext);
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
  let visible = !("IntersectionObserver" in window);
  let frame = null;
  let previousTime = null;
  let elapsed = 0;

  function draw() {
    const entrance = reducedMotion.matches ? 1 : Math.min(1, elapsed / ENTRANCE_MS);
    renderer.render(elapsed, entrance);
  }

  function animate(now) {
    if (previousTime !== null) elapsed += Math.min(now - previousTime, 50);
    previousTime = now;
    draw();
    frame = requestAnimationFrame(animate);
  }

  function updatePlayback() {
    const playing = !canvas.hidden && visible && !reducedMotion.matches && !document.hidden;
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
    renderer.resize(width);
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
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    }).observe(visual);
  }
  reducedMotion.addEventListener("change", () => {
    elapsed = Math.max(elapsed, ENTRANCE_MS);
    draw();
    updatePlayback();
  });
  document.addEventListener("visibilitychange", updatePlayback);
}
