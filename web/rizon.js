const heroQ = [18, -25, 0, 105, 0, 40, 18].map((x) => x * deg);
function project(az = -0.42, el = 0.3, cx = 160, cy = 327, k = 0.36) {
  const c = Math.cos(az),
    s = Math.sin(az),
    h = Math.cos(el),
    v = Math.sin(el);
  const R = [c, -s, 0, -s * v, -c * v, -h, s * h, c * h, -v];
  return {
    R,
    k,
    pt: (p) => {
      const [x, y, z] = dot3(R, p);
      return [cx + k * x, cy + k * y, k * z];
    },
  };
}
// Small offline triangle rasterizer. Smooth vertex normals and an orthographic depth buffer.
function arrayData(s, T) {
  return new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
}
const parts = meshData.map(([id, white, p, n, f]) => [
  id,
  white,
  arrayData(p, Float32Array),
  arrayData(n, Float32Array),
  arrayData(f, Uint16Array),
]);
// The upstream link4_0.obj has positions and faces, but no vn records.
// Accumulate area-weighted triangle normals, respecting split vertices.
for (const part of parts) {
  const [, , p, n, faces] = part;
  if (n.length) continue;
  const normals = new Float32Array(p.length);
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = Array.from(faces.subarray(i, i + 3), (v) => 3 * v);
    for (let k = 0; k < 3; k++) {
      const u = (k + 1) % 3,
        v = (k + 2) % 3;
      const cross =
        (p[b + u] - p[a + u]) * (p[c + v] - p[a + v]) - (p[b + v] - p[a + v]) * (p[c + u] - p[a + u]);
      for (const j of [a, b, c]) normals[j + k] += cross;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1;
    for (let j = 0; j < 3; j++) normals[i + j] /= length;
  }
  part[3] = normals;
}
const canvas = document.createElement("canvas");
let cached = "",
  lastImg;
function paint(info, pr, scale = 2) {
  return rasterMesh(info, pr, scale, parts, canvas, 680, 425, true);
}
function rasterMesh(info, pr, scale, geometry, surface, width, height, asURL = false) {
  const ctx = surface.getContext("2d");
  const token = asURL && JSON.stringify([info.links, pr.R, scale, pr.k]);
  if (asURL && token === cached) return lastImg;
  const W = (surface.width = Math.round(width * scale)),
    H = (surface.height = Math.round(height * scale));
  const img = ctx.createImageData(W, H),
    pixels = img.data,
    dep = new Float32Array(W * H).fill(1e6);
  for (const [id, white, p, n, f] of geometry) {
    const frame = info.links[id],
      M = mm(pr.R, frame.R),
      t = pr.pt(frame.p);
    const a = new Float32Array((p.length / 3) * 4);
    for (let i = 0, j = 0; i < p.length; i += 3, j += 4) {
      for (let l = 0; l < 3; l++)
        a[j + l] =
          scale * (t[l] + pr.k * (M[l * 3] * p[i] + M[l * 3 + 1] * p[i + 1] + M[l * 3 + 2] * p[i + 2]));
      const x = M[0] * n[i] + M[1] * n[i + 1] + M[2] * n[i + 2],
        y = M[3] * n[i] + M[4] * n[i + 1] + M[5] * n[i + 2],
        z = M[6] * n[i] + M[7] * n[i + 1] + M[8] * n[i + 2];
      const light = Math.max(0, -0.44 * x - 0.72 * y - 0.53 * z),
        rim = Math.max(0, 0.86 * x - 0.46 * y - 0.22 * z);
      const shine = Math.max(0, -0.25 * x - 0.42 * y - 0.87 * z) ** 24;
      a[j + 3] = white
        ? 148 + 110 * light + 90 * rim + 29 * shine - 36 * y
        : 54 + 68 * light + 91 * rim + 89 * shine - 23 * y;
    }
    for (let i = 0; i < f.length; i += 3) {
      const j = f[i] * 4,
        b = f[i + 1] * 4,
        d = f[i + 2] * 4,
        x = a[j],
        y = a[j + 1],
        u = a[b] - x,
        v = a[b + 1] - y,
        r = a[d] - x,
        s = a[d + 1] - y,
        D = u * s - v * r;
      if (!D) continue;
      const X0 = Math.max(0, Math.ceil(x + Math.min(0, u, r))),
        X1 = Math.min(W - 1, Math.floor(x + Math.max(0, u, r)));
      const Y0 = Math.max(0, Math.ceil(y + Math.min(0, v, s))),
        Y1 = Math.min(H - 1, Math.floor(y + Math.max(0, v, s)));
      for (let Y = Y0; Y <= Y1; Y++)
        for (let X = X0; X <= X1; X++) {
          const m = ((X - x) * s - (Y - y) * r) / D,
            h = (u * (Y - y) - v * (X - x)) / D,
            w = 1 - m - h;
          if (m < 0 || h < 0 || w < 0) continue;
          const k = Y * W + X,
            z = w * a[j + 2] + m * a[b + 2] + h * a[d + 2];
          if (z >= dep[k]) continue;
          dep[k] = z;
          const tone = w * a[j + 3] + m * a[b + 3] + h * a[d + 3];
          pixels[k * 4] = tone * 0.95;
          pixels[k * 4 + 1] = tone;
          pixels[k * 4 + 2] = tone + 8;
          pixels[k * 4 + 3] = 255;
        }
    }
  }
  ctx.putImageData(img, 0, 0);
  if (!asURL) return;
  cached = token;
  return (lastImg = canvas.toDataURL());
}
function armArt(info, pr, scale = 2) {
  const pts = info.links.map((l) => pr.pt(l.p)),
    [x, y] = pts[0];
  const a = pts[7],
    end = pr.pt(info.tcp);
  // Project the tool-local X and Z axes so the fingers rotate with J7.
  const r = mm(pr.R, info.R);
  const dx = pr.k * r[0],
    dy = pr.k * r[3];
  const zx = (end[0] - a[0]) / 160,
    zy = (end[1] - a[1]) / 160;
  const matrix = [dx, dy, zx, zy, a[0], a[1]].join(" ");
  const fingers = [-1, 1]
    .map((sign) => {
      const xx = dx * sign,
        yy = dy * sign;
      const point = (x, z) => [a[0] + xx * x + zx * z, a[1] + yy * x + zy * z].join(" ");
      return `<path d="M${point(39, 103)} L${point(39, 136)} L${point(23, 158)}" stroke="#3f4c58" stroke-width="${pr.k * 11}" fill="none" stroke-linejoin="round"/>`;
    })
    .join("");
  return `<ellipse cx="${x}" cy="${y}" rx="${pr.k * 101}" ry="13" fill="#3d5263" opacity=".19"/>
 <image href="${paint(info, pr, scale)}" width="680" height="425"/>
 ${fingers}
 <path d="M${a[0] + zx * 57} ${a[1] + zy * 57} L${a[0] + zx * 106} ${a[1] + zy * 106}" stroke="#2d3641" stroke-width="${pr.k * 48}"/>
 <g transform="matrix(${matrix})">
 <rect x="-41" y="56" width="82" height="12" rx="4" fill="#eb681a"/><rect x="-49" y="68" width="98" height="39" rx="7" fill="#2d3641"/>
 <rect x="-42" y="73" width="82" height="17" rx="4" fill="#515c68"/>
 </g>`;
}
