/** The outline of a cushion: sides pulled in, corners rounded to soft points. The same shape make-art.py draws. */
export const cushionPath = (x: number, y: number, w: number, h: number, k = 1) => {
  const [a, b, c, d] = [8 * k, 14 * k, 5 * k, 2 * k];
  const p = (px: number, py: number) => `${(x + px).toFixed(1)} ${(y + py).toFixed(1)}`;
  return `M${p(a, b)}Q${p(d, d)} ${p(b, c)}Q${p(w / 2, b)} ${p(w - b, c)}Q${p(w - d, d)} ${p(w - a, b)}Q${p(w - a - b * 0.6, h / 2)} ${p(w - a, h - b)}Q${p(w - d, h - d)} ${p(w - b, h - c)}Q${p(w / 2, h - b)} ${p(b, h - c)}Q${p(d, h - d)} ${p(a, h - b)}Q${p(a + b * 0.6, h / 2)} ${p(a, b)}Z`;
};

/** Evenly spaced points along such an outline, for something to travel around it. */
export const walk = (path: string, count: number) => {
  const n = path.match(/-?[\d.]+/g)!.map(Number);
  const fine: [number, number][] = [];
  let [x, y] = n;
  for (let i = 2; i < n.length; i += 4) {
    const [cx, cy, ex, ey] = n.slice(i, i + 4);
    for (let t = 0; t < 1; t += 0.05) fine.push([(1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ey]);
    [x, y] = [ex, ey];
  }
  fine.push([x, y]);
  const far = [0];
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const length = far[far.length - 1];
  const points = Array.from({ length: count + 1 }, (_, i) => fine[Math.max(0, far.findIndex((f) => f >= (length * i) / count - 0.001))]);
  return { length, xs: points.map((p) => p[0]), ys: points.map((p) => p[1]) };
};
