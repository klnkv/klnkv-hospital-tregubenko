/** Camera bookmarks shared by the interactive view and still exports. */
export const BRAMA_VIEWS: {
  name: string;
  eye: [number, number, number];
  target: [number, number, number];
  fov: number;
}[] = [
  { name: "Зал", eye: [0.28, 1.42, 8], target: [0, 2.9, -8], fov: 72 },
  { name: "Отражения", eye: [-2.9, 0.13, 7.4], target: [0, 1.4, -8], fov: 64 },
  {
    name: "Светильник",
    eye: [2.92, 1.7, 3.94],
    target: [4.25, 1.76, 6.25],
    fov: 38,
  },
  { name: "Свод", eye: [-1.9, 1.7, 7.4], target: [0.1, 6.2, 1.6], fov: 68 },
];
