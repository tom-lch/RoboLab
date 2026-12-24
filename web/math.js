// Tagged strings keep TeX backslashes intact. Each line is one display equation.
function tex(strings) {
  return "$$" + String.raw(strings) + "$$";
}

function typeset(source, displayMode = false) {
  return katex.renderToString(source, { displayMode, strict: "ignore", trust: false });
}

function inlineMath(text) {
  const parts = text.split("$");
  if (parts.length % 2 === 0) throw new Error("Unpaired math delimiter in " + text);
  return parts.map((part, i) => (i % 2 ? typeset(part) : esc(part))).join("");
}

// SVG text cannot contain KaTeX's HTML and MathML. Keep coordinates in SVG units.
function mathLabel(x, y, source, size = 16, color = "#344355") {
  return `<foreignObject x="${x - 100}" y="${y - size * 1.5}" width="200" height="${size * 2.5}">
    <div xmlns="http://www.w3.org/1999/xhtml" style="text-align:center;font-size:${size}px;color:${color};line-height:2">${typeset(source)}</div>
  </foreignObject>`;
}

function equation(value) {
  if (!value.startsWith("$$")) return `<div class="concept">${inlineMath(value)}</div>`;
  const rows = value
    .slice(2, -2)
    .split("\n")
    .map((row) => typeset(row.trim(), true));
  return `<div class="formula">${rows.join("")}</div>`;
}
