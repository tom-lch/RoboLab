// Explanatory axonometric illustration. The diagram below is not a scale drawing of the camera setup.
function scene(u, v, z, bias, phase) {
  const x = 483 + (u - 380) * 0.74 + (v - 150) * 0.42 + bias * 0.72,
    y = 305 + (v - 150) * 0.39 - (u - 380) * 0.19 + (z - 800) * 0.5;
  const axis = (
    x,
    y,
    s,
  ) => `<g transform="translate(${x} ${y})" stroke-width="2" font-size="12" font-weight="700" font-family="Arial">
 ${[
   [64, 25, "#ee5945", "X"],
   [-54, 25, "#14a779", "Y"],
   [0, -63, "#3986e9", "Z"],
 ]
   .map(
     ([a, b, c, t]) =>
       `<g><path d="M0 0 L${a * s} ${b * s}" stroke="#fff" stroke-width="4"/><path d="M0 0 L${a * s} ${b * s}" stroke="${c}"/><path d="M-7 -3L2 0L-7 3Z" transform="translate(${a * s} ${b * s}) rotate(${(Math.atan2(b, a) * 180) / Math.PI})" fill="${c}"/><text x="${a * s * 1.17}" text-anchor="middle" y="${b * s * 1.17 + 4}" fill="${c}">${t}</text></g>`,
   )
   .join("")}<circle r="3" fill="#333" stroke="white"/></g>`;
  return `<svg viewBox="0 0 680 425" role="img" aria-label="相机俯视橙色目标，视线随输入更新。左侧为机械臂基座。">
 <defs>
 ${Object.entries({
   ceramic: ["#fff", "#f5f6f6", "#e0e5e9", "#acb6c0"],
   steel: ["#8c9aa7", "#fafbfc", "#c1c9d1", "#74818f", "#4a5661"],
   dark: ["#171d25", "#495460", "#242c36", "#10151d"],
   hot: ["#ff9b45", "#ff7025", "#f05412", "#c13c0c"],
   body: ["#a7b1ba", "#eef2f4", "#fff", "#d2d9df", "#97a1ac"],
 })
   .map(
     ([k, a]) =>
       `<linearGradient id="${k}" x2="${k === "ceramic" || k === "hot" ? ".45" : "1"}" y2="${k === "ceramic" || k === "hot" ? "1" : "0"}">${a.map((v, i) => `<stop offset="${i / (a.length - 1)}" stop-color="${v}"/>`).join("")}</linearGradient>`,
   )
   .join("")}
 <linearGradient id="beam" x2="0" y2="1"><stop stop-color="#4e98ed" stop-opacity=".24"/><stop offset="1" stop-color="#60aeff" stop-opacity=".035"/></linearGradient>
 <radialGradient id="fade"><stop stop-color="white"/><stop offset=".72" stop-color="white" stop-opacity=".76"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
 <mask id="gridMask"><ellipse cx="336" cy="296" rx="421" ry="152" fill="url(#fade)"/></mask>
 <filter id="soft" x="-60%" y="-100%" width="220%" height="300%"><feGaussianBlur stdDeviation="8"/></filter>
 </defs>
 <g mask="url(#gridMask)" stroke="#cad2da" stroke-width=".84">${Array.from({ length: 47 }, (_, i) => `<path d="M-40 ${i * 21 - 340} l800 328 M-40 ${i * 21 - 12} l800 -328"/>`).join("")}</g>
 <g fill="#263c50" filter="url(#soft)" opacity=".17"><ellipse cx="153" cy="314" rx="56" ry="23"/><path d="M147 316l75 -30 158 14 5 7-170 1z"/></g>
 <path d="M496 108L324 292 486 365 646 286 489 223Z" fill="url(#beam)"/>
 <path d="M496 108L486 365 646 286Z" fill="#83b9ed" opacity=".095"/>
 <path d="M324 292L486 365 646 286 489 223Z" fill="#c0e1ff" fill-opacity=".18" stroke="#76a9db" stroke-dasharray="5 5"/>
 <path d="M324 292L496 108 646 286M496 108L486 365M496 108L489 223" stroke="#73a8de" opacity=".84" stroke-dasharray="5 5" fill="none"/>
 <path d="M137 315L${x} ${y}" fill="none" stroke="#f5742e" stroke-width="1.8" stroke-dasharray="6 4" opacity="${phase === 2 ? 1 : 0.55}"/>
 <path d="M496 108L${x} ${y}" stroke="#2273d9" stroke-width="${phase === 1 ? 3 : 1.75}" stroke-dasharray="6 4"/>
 ${armArt(forward(heroQ), project(-0.23, 0.32, 137, 315, 0.365), 3)}
 <g transform="translate(496 76)">
 <rect x="-21" y="13" width="41" height="21" rx="5" fill="url(#dark)"/><ellipse cy="32" rx="20" ry="6" fill="#141b26"/><ellipse cy="32" rx="13" ry="4" fill="#29517d"/><ellipse cy="32" rx="7" ry="2.8" fill="#65afff"/>
 <path d="M-33 -15l41 9 27-11v31L8 26l-41-10Z" fill="url(#dark)" stroke="#161d29"/>
 <path d="M-33 -15L-8-25 35-17 8-5Z" fill="#616f7e"/>
 <path d="M8-5L35-17V14L8 26Z" fill="#222a35"/>
 <path d="M-26-6l22 5v10l-22-5Z" fill="#1c2430"/><circle cx="-20" cy="0" r="2.4" fill="#66e4bc"/>
 <path d="M15 0l13-6m-13 11l13-6" stroke="#536476" stroke-width="2"/></g>
 <g transform="translate(42 176)"><path d="M60 8H85L107 34" fill="none" stroke="#72808a"/><text fill="#495666" font-size="14" font-weight="600">Rizon 4</text></g>
  <g transform="translate(${x} ${y})">
 <ellipse rx="34" ry="11" fill="#934120" opacity=".22" filter="url(#soft)"/>
 <ellipse rx="43" ry="18" fill="none" stroke="#f26821" stroke-dasharray="4 3"/>
 <path d="M-23-31L0-21 23-31V-8L0 3 -23-8Z" fill="#f76819"/><path d="M0-21L23-31V-8L0 3Z" fill="#c8460a"/>
 <path d="M-23-31L0-41 23-31 0-21Z" fill="#ff9b42"/>
 <path d="M0-41V-64" stroke="#b94c0c"/><circle cy="-41" r="3" fill="#fff" stroke="#e26423"/>
 </g>
 ${axis(137, 315, 0.85)}
 <g font-size="14" fill="#42505f" font-weight="550">
 <path d="M137 320l-23 33H87M525 77h29l12 11" stroke="#82909b" fill="none"/>
 <text x="64" y="371">基座坐标系</text><text x="563" y="106">相机坐标系</text>
 <g transform="translate(${x} ${y - 75})"><rect x="-35" y="-16" width="70" height="25" rx="6" fill="white" stroke="#f5ceb3"/><text fill="#c65116" text-anchor="middle" y="1">目标点 P</text></g></g>
 </svg>`;
}
