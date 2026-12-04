import { MAP, SURVEY } from './config.js';
import { seededRandom } from './random.js';

const TAU = Math.PI * 2;
const GOLD = '#ffd29a';
const MINT = '#9bf0d7';
const MONO = 'monospace';

function layer(width, height) {
  const bitmap = document.createElement('canvas');
  bitmap.width = width;
  bitmap.height = height;
  return bitmap.getContext('2d');
}

function oval(ctx, x, y, rx, ry, turn = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, TAU);
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function polygon(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function glow(ctx, x, y, radius, color) {
  const fade = ctx.createRadialGradient(x, y, 0, x, y, radius);
  fade.addColorStop(0, color);
  fade.addColorStop(1, 'transparent');
  ctx.fillStyle = fade;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function label(ctx, text, x, y, color, font = `12px ${MONO}`) {
  ctx.font = font;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#080b18';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function createNebula() {
  const ctx = layer(MAP.width, MAP.height);
  const random = seededRandom(16549);
  ctx.fillStyle = '#080a17';
  ctx.fillRect(0, 0, MAP.width, MAP.height);
  glow(ctx, 685, 246, 465, '#322455');
  glow(ctx, 470, 565, 450, '#172c51');
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 720; i++) {
    const x = 150 + random() * 820;
    const y = 620 - x * 0.51 + Math.sin(x / 125) * 70 + (random() - 0.5) * (100 + 125 * random());
    glow(ctx, x, y, 13 + random() * 90, i % 5 === 0 ? '#ba587717' : '#525ec713');
  }
  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 4400; i++) {
    const x = 100 + random() * 870;
    const y = 620 - x * 0.51 + Math.sin(x / 125) * 70 + (random() - 0.5) * 225;
    ctx.fillStyle = i % 3 ? '#a9b4fc23' : '#f9b1be20';
    ctx.fillRect(x, y, 1, 1);
  }
  return ctx.canvas;
}

function makePlanet(site) {
  const size = site.r * 4;
  const ctx = layer(size, size);
  const pixels = ctx.createImageData(size, size);
  const base = site.color.slice(1).match(/../g).map((hex) => Number.parseInt(hex, 16));
  const random = seededRandom(site.texture);
  const phase = random() * TAU;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5) / (size / 2) - 1;
      const v = (y + 0.5) / (size / 2) - 1;
      const edge = 1 - u * u - v * v;
      if (edge <= 0) continue;
      const z = Math.sqrt(edge);
      const lon = Math.atan2(u, z);
      const lat = Math.asin(v);
      const swirl = Math.sin(8 * lon + 5 * lat + phase) + Math.cos(8 * lat - 3 * lon);
      const bands = Math.sin(lat * 25 + swirl * 1.2 + lon * 3);
      const flecks = Math.sin(21 * lon + 17 * lat + swirl) * Math.cos(34 * lat - lon * 14);
      const grain = (random() - 0.5) * 0.12;
      const terrain = site.kind === 'ringed giant'
        ? bands * 0.23 + Math.sin(lat * 60 + swirl) * 0.08
        : swirl * 0.19 + bands * 0.1 + flecks * 0.19;
      const light = Math.max(0, -u * 0.58 - v * 0.46 + z * 0.55);
      const atmosphere = Math.max(0, 0.3 - z) * Math.max(0, -u - v + 0.25);
      const offset = (y * size + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        pixels.data[offset + channel] = base[channel] * (0.17 + light * (0.81 + terrain + grain)) +
          atmosphere * 175 + (channel === 2 ? 17 : 5);
      }
      pixels.data[offset + 3] = Math.min(255, edge * size * 140);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return ctx.canvas;
}

function drawChartGrid(ctx) {
  ctx.setLineDash([2, 6]);
  for (let x = 36; x < MAP.width; x += 94) line(ctx, [[x, 26], [x, 606]], '#9ca8e329');
  for (let y = 26; y < 620; y += 83) line(ctx, [[36, y], [887, y]], '#9ca8e329');
  ctx.setLineDash([]);
  for (let x = 36; x <= 887; x += 94) {
    for (let y = 26; y <= 608; y += 83) {
      line(ctx, [[x - 3, y], [x + 3, y]], '#b9c6e34c');
      line(ctx, [[x, y - 3], [x, y + 3]], '#b9c6e34c');
    }
  }
  ctx.strokeStyle = '#9ca8e346';
  ctx.strokeRect(35.5, 25.5, 852, 581);
  label(ctx, 'RA 03h / DEC −14°', 46, 626, '#94a2bf', '11px monospace');
  line(ctx, [[755, 588], [861, 588]], '#a1aec4');
  line(ctx, [[755, 583], [755, 593]], '#a1aec4');
  line(ctx, [[861, 583], [861, 593]], '#a1aec4');
  label(ctx, '100 au', 783, 580, '#a1aec4', '11px monospace');
}

function drawRings(ctx, site, front) {
  ctx.save();
  ctx.rotate(-0.38);
  for (let i = 0; i < 22; i++) {
    if (i === 7 || i === 16) continue;
    const radius = site.r * 1.26 + i * 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.34, 0, front ? 0 : Math.PI, front ? Math.PI : TAU);
    ctx.strokeStyle = i % 4 ? '#ebbe9859' : '#ffe2adb5';
    ctx.lineWidth = i % 4 ? 1 : 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawStation(ctx, site) {
  ctx.save();
  ctx.rotate(site.kind === 'relay' ? -0.42 : 0.56);
  const color = site.color;
  ctx.fillStyle = '#4a6781';
  for (const side of [-1, 1]) {
    ctx.fillRect(side * 20 - 11, -6, 22, 12);
    for (let offset = -9; offset < 10; offset += 4) {
      line(ctx, [[side * 20 + offset, -6], [side * 20 + offset, 6]], '#8aadc8');
    }
    line(ctx, [[0, 0], [side * 30, 0]], color, 2);
  }
  polygon(ctx, [[-8, -11], [6, -11], [11, -2], [6, 10], [-8, 10], [-12, 0]], '#d6d8cd');
  ctx.fillStyle = '#3b5067';
  ctx.fillRect(-6, -7, 8, 14);
  glow(ctx, 6, -2, 14, color);
  ctx.restore();
}

function drawAnomaly(ctx, site, time) {
  glow(ctx, 0, 0, 72, '#b65cff8c');
  glow(ctx, 0, 0, 24, '#fbcfff');
  for (let branch = 0; branch < 5; branch++) {
    const points = [];
    for (let i = 0; i < 100; i++) {
      const t = i / 100;
      const angle = branch * TAU / 5 + t * 4.2 + time * 0.62;
      points.push([Math.cos(angle) * t * 48, Math.sin(angle) * t * 29]);
    }
    line(ctx, points, '#bf76fc66', 5);
    line(ctx, points, '#eac8ffcf', 1.3);
  }
  oval(ctx, 0, 0, 51, 23, -0.38);
  ctx.strokeStyle = '#daa8ff9b';
  ctx.stroke();
  polygon(ctx, [[0,-12],[4,-2],[14,0],[4,3],[0,12],[-4,3],[-14,0],[-4,-2]], '#faeeff');
}

function drawSite(ctx, site, bitmap, selected, time) {
  ctx.save();
  ctx.translate(site.x, site.y);
  if (site.hazard || selected) {
    ctx.setLineDash(selected ? [4, 5] : [1, 6]);
    oval(ctx, 0, 0, site.r + (selected ? 15 : 18), site.r + (selected ? 15 : 18));
    ctx.strokeStyle = selected ? GOLD : '#ff8e78b5';
    ctx.lineWidth = selected ? 1.4 : 1;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  glow(ctx, 0, 0, site.r * 1.7, site.color + '63');
  if (site.boost) drawAnomaly(ctx, site, time);
  else if (!bitmap) drawStation(ctx, site);
  else {
    if (site.kind === 'ringed giant') drawRings(ctx, site, false);
    ctx.drawImage(bitmap, -site.r, -site.r, site.r * 2, site.r * 2);
    if (site.kind === 'ringed giant') drawRings(ctx, site, true);
  }
  ctx.textAlign = 'center';
  label(ctx, site.name, 0, site.r + 20, selected ? GOLD : '#f4e8dc', '600 16px system-ui');
  const tag = site.collected ? '✓ RECOVERED' : site.scanned ? '✓ CHARTED' :
    site.hazard ? 'ION HAZARD' : site.fuel ? `${site.kind.toUpperCase()} / CACHE` : site.kind.toUpperCase();
  label(ctx, tag, 0, site.r + 36, site.scanned ? MINT : '#9cabc8', '10px monospace');
  ctx.restore();
}

function drawCourse(ctx, state, target) {
  if (!target) return;
  const { ship } = state;
  ctx.setLineDash([5, 7]);
  line(ctx, [[ship.x, ship.y], [target.x, target.y]], '#ffd29a96');
  ctx.setLineDash([]);
  if ('id' in target) {
    oval(ctx, target.x, target.y, target.r + SURVEY.range, target.r + SURVEY.range);
    ctx.strokeStyle = '#ffd29a24';
    ctx.stroke();
  } else {
    polygon(ctx, [[target.x, target.y - 4], [target.x + 4, target.y], [target.x, target.y + 4], [target.x - 4, target.y]], GOLD);
  }
}

function drawShip(ctx, state) {
  const { ship } = state;
  for (const spark of state.particles) {
    ctx.globalAlpha = Math.min(1, spark.life * 1.6);
    ctx.fillStyle = spark.life > 0.48 ? '#ffcd83' : '#ef795a';
    ctx.fillRect(spark.x, spark.y, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  oval(ctx, 0, 0, 29, 29);
  ctx.strokeStyle = '#ffdb9870';
  ctx.stroke();
  ctx.rotate(ship.angle);
  if (ship.power > 0) {
    const flame = (20 + Math.sin(state.visualTime * 67) * 6) * ship.power;
    glow(ctx, -22, 0, 30, '#ff7f4b92');
    polygon(ctx, [[-13,-6],[-17-flame,0],[-13,6]], '#ff8e53');
    polygon(ctx, [[-13,-3],[-16-flame*0.68,0],[-13,3]], '#fff2bb');
  }
  polygon(ctx, [[23,0],[4,-6],[-10,-17],[-17,-15],[-11,-5],[-16,0],[-11,5],[-17,15],[-10,17],[4,6]], '#e9dbbf');
  polygon(ctx, [[23,0],[4,6],[-10,17],[-17,15],[-8,5],[-13,0]], '#a98e7b');
  polygon(ctx, [[14,0],[4,-3],[-5,0],[4,3]], '#79e1d9');
  line(ctx, [[-15,-15],[-9,-16]], '#ffb16d', 2);
  line(ctx, [[-15,15],[-9,16]], '#ffb16d', 2);
  ctx.restore();
  label(ctx, 'KESTREL', ship.x + 32, ship.y - 19, GOLD, 'bold 11px monospace');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const nebula = createNebula();
  const random = seededRandom(81387);
  const stars = Array.from({ length: 510 }, () => ({
    x: random() * MAP.width, y: random() * MAP.height, depth: random(), shine: random(),
  }));
  let sites = null;
  let planets = [];
  return (state) => {
    if (state.sites !== sites) {
      sites = state.sites;
      planets = sites.map((site) => site.r > 24 && !site.boost ? makePlanet(site) : null);
    }
    ctx.drawImage(nebula, 0, 0);
    for (const star of stars) {
      const x = (star.x - (state.ship.x - 440) * star.depth * 0.12 + MAP.width) % MAP.width;
      const y = (star.y - (state.ship.y - 320) * star.depth * 0.12 + MAP.height) % MAP.height;
      ctx.globalAlpha = (0.22 + 0.65 * star.shine) * (0.87 + 0.13 * Math.sin(state.visualTime * 2 + star.x));
      ctx.fillStyle = star.depth > 0.63 ? '#fff1cb' : '#abbcf3';
      if (star.shine > 0.986) {
        glow(ctx, x, y, 11, '#c8d6ff70');
        line(ctx, [[x-5,y],[x+5,y]], '#d5e1ff95');
        line(ctx, [[x,y-5],[x,y+5]], '#d5e1ff95');
      }
      ctx.fillRect(x, y, 0.6 + star.depth * 1.3, 0.6 + star.depth * 1.3);
    }
    ctx.globalAlpha = 1;
    drawChartGrid(ctx);
    const target = state.sites[state.target] ?? state.waypoint;
    drawCourse(ctx, state, target);
    for (const site of sites) drawSite(ctx, site, planets[site.id], target === site, state.visualTime);
    if (state.pulse) {
      const age = (state.visualTime - state.pulse.at) / 1.5;
      if (age < 1) {
        ctx.globalAlpha = (1 - age) * 0.86;
        for (const scale of [0.73, 1, 1.24]) {
          const radius = state.pulse.r + (10 + age * 134) * scale;
          oval(ctx, state.pulse.x, state.pulse.y, radius, radius);
          ctx.strokeStyle = state.pulse.color;
          ctx.lineWidth = scale === 1 ? 3 : 1;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
    drawShip(ctx, state);
  };
}
