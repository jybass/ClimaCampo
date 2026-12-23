import city from "../cidade.json";
export const border = city.features[0].geometry.coordinates[0];
export type Point = [number, number];
export const center: Point = [-28.26, -52.41];
export function inside([y, x]: Point) {
  let ok = false;
  for (let i = 0, j = border.length - 1; i < border.length; j = i++) {
    const [a, b] = border[i],
      [c, d] = border[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) ok = !ok;
  }
  return ok;
}
export function near(p: Point): Point {
  let min = Infinity,
    point = center;
  for (let y = -2854; y <= -2800; y += 3)
    for (let x = -5280; x < -5200; x += 3) {
      const ref: Point = [y / 100, x / 100],
        dist = Math.hypot(p[0] - ref[0], (p[1] - ref[1]) * 0.88);
      if (dist < min && inside(ref) && dist > 1e-10) {
        point = ref;
        min = dist;
      }
    }
  return point;
}
