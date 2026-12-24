// Rizon 4 kinematics using the MJCF local transforms. All distances below in mm.
const eye = [1, 0, 0, 0, 1, 0, 0, 0, 1];
function dot3(m, [a, b, c]) {
  return [
    a * m[0] + b * m[1] + c * m[2],
    a * m[3] + b * m[4] + c * m[5],
    a * m[6] + b * m[7] + c * m[8],
  ];
}
function mm(a, b) {
  const r = [];
  for (let i = 0; i < 9; i += 3)
    for (let j = 0; j < 3; j++) r.push(a[i] * b[j] + a[i + 1] * b[j + 3] + a[i + 2] * b[j + 6]);
  return r;
}
function forward(q, tool = 160) {
  let p = [0, 0, 0],
    R = eye;
  const links = [{ p, R }];
  for (let i = 0; i < 7; i++) {
    const [off, pre, axis] = chain[i],
      c = Math.cos(q[i]),
      s = Math.sin(q[i]);
    p = add(p, dot3(R, off));
    R = mm(mm(R, pre), axis === 1 ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]);
    links.push({ p, R });
  }
  return { links, tcp: add(p, dot3(R, [0, 0, tool])), R };
}
