import { locById, TOWN_MAP, TOWN_MAP_W as W, TOWN_MAP_H as H } from "./town";

export const ids = [3, 4, 5, 6, 11] as const;
export type SiteId = (typeof ids)[number];
export const titles = {
  3: "Жилой квартал",
  4: "Пост медсестры",
  5: "Архив ЖЭКа",
  6: "Квартира Егора",
  11: "Рынок",
};
const boxes: Record<SiteId, number[]> = {
  3: [54, 240, 364, 309, 364, 370],
  4: [463, 240, 387, 309, 612, 379],
  5: [62, 756, 332, 756, 420, 705],
  6: [1306, 609, 393, 609, 1484, 558],
  11: [1091, 825, 230, 825, 1040, 786],
};
const ax = (u: number) => 2 * (u * W - 220);
const ay = (v: number) => 2 * (v * H - 195);
const gold = "#ffca63";
export function townMap(url = TOWN_MAP) {
  const pins = ids
    .map((id) => {
      const p = locById(id)!;
      const x = ax(p.x),
        y = ay(p.y);
      const [l, t, w, end, u, v] = boxes[id];
      const leader =
        "M" +
        x +
        " " +
        y +
        " L" +
        u +
        " " +
        v +
        " L" +
        (l + w * 0.47) +
        " " +
        end;
      return `<g role="button" tabindex="0" aria-label="${titles[id]}" data-id="${id}">
      <path d="${leader}" stroke="#090b0c" stroke-width="10" fill="none"/>
      <path d="${leader}" stroke="${gold}" stroke-width="3.5" fill="none"/>
      <rect class="tag" x="${l}" y="${t}" width="${w}" height="70" rx="7" fill="#0e1214" stroke="${gold}" stroke-width="2"/>
      <text x="${l + 17}" y="${t + 47}" font-size="34" font-weight="bold" fill="${gold}">${String(id).padStart(2, "0")}</text>
      <text x="${l + 76}" y="${t + 47}" font-size="35" font-weight="bold" fill="#fff">${titles[id]}</text>
      <circle cx="${x}" cy="${y}" r="35" fill="#000" stroke="${gold}" stroke-width="2"/>
      <circle class="pin" cx="${x}" cy="${y}" r="28" fill="${gold}"/>
      <text x="${x}" y="${y + 10}" text-anchor="middle" font-size="30" font-weight="bold" fill="#111">${id}</text>
    </g>`;
    })
    .join("");
  const other = locById(6)!.sites![0]!;
  const x = ax(other.x),
    y = ay(other.y);
  return `<svg id="atlas" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1400" font-family="Arial,sans-serif" aria-label="Предлагаемые места на карте Last Resort Town">
    <defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#050708" stop-opacity=".98"/><stop offset=".22" stop-color="#080a0c" stop-opacity=".2"/><stop offset=".77" stop-color="#080a0c" stop-opacity=".2"/><stop offset="1" stop-color="#050708" stop-opacity=".97"/></linearGradient></defs>
    <image href="${url}" width="${2 * W}" height="${2 * H}" x="-440" y="-390" style="filter:grayscale(1) brightness(.76)"/>
    <rect width="1800" height="1012" fill="url(#shade)"/>
    <text x="54" y="83" font-size="51" font-weight="bold" letter-spacing="3" fill="white">LAST RESORT TOWN</text>
    <text x="57" y="134" font-size="28" letter-spacing="3" fill="${gold}">РАЗМЕЩЕНИЕ ДЕКОРАЦИЙ  /  ВАРИАНТ 01</text>
    <g transform="translate(1709 87)" fill="#fff"><path d="M0 -49L15 1L0 -10L-15 1Z"/><text y="35" text-anchor="middle" font-size="24">С</text></g>
    <g transform="translate(${x} ${y})">
      <circle r="29" fill="#111" stroke="#e6e5dc" stroke-dasharray="6 4" stroke-width="3"/>
      <text y="10" text-anchor="middle" font-size="29" font-weight="bold" fill="white">6</text>
      <rect x="38" y="-25" width="268" height="50" rx="5" fill="#0b0c0d" opacity=".95"/>
      <text x="52" y="8" font-size="25" fill="#efeee8">Второй адрес</text>
    </g>
    ${pins}
    ${[30,15,9,26].map(id => {
      const loc=locById(id)!;
      return [loc,...(loc.sites ?? [])].map(p =>
        `<g role="button" tabindex="0" data-id="${id}" aria-label="${loc.name}" transform="translate(${ax(p.x)} ${ay(p.y)})">
          <title>${loc.name}</title><circle class="pin" r="30" fill="#101112" stroke="${gold}" stroke-width="4"/>
          <text text-anchor="middle" y="10" font-weight="bold" font-size="29" fill="white">${id}</text></g>`).join("");
    }).join("")}
    <text x="56" y="1390" font-size="25" letter-spacing="1" fill="#d7d7cf">Номера по атласу города</text>
    <text x="1744" y="1390" text-anchor="end" font-size="25" fill="#d7d7cf">24.12.2026</text>
  </svg>`;
}
