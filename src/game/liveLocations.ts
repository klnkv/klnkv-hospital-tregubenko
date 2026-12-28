// Atlas entries without municipal addresses. Keep the numbered poster and passages intact.
export const liveLocations = [
  {
    key: "live-room",
    title: "Комната с зелёным диваном",
    tags: "диван пульт ноутбук комната",
  },
  {
    key: "live-club",
    title: "Клуб с оранжевым светом",
    tags: "сцена клуб пульт прожекторы",
  },
  {
    key: "live-balcony",
    title: "Ночной балкон",
    tags: "улица балкон перила ночь",
  },
  {
    key: "live-tile",
    title: "Санузел с DJ-пультом",
    tags: "ванная санузел туалет плитка пульт",
    draft: true,
  },
  {
    key: "live-foil",
    title: "Санузел в красной плёнке",
    tags: "ванная глянец красный плёнка туалет",
  },
  {
    key: "live-halo",
    title: "Световое кольцо",
    tags: "ореол круг янтарный дым сцена",
  },
  {
    key: "live-mesh",
    title: "Сцена за решёткой",
    tags: "цех сетка решётка четыре деки софиты",
  },
  {
    key: "live-corridor",
    title: "Красный коридор",
    tags: "красный тоннель туннель лампы",
  },
  {
    key: "live-pool",
    title: "Бассейн под стеклянным куполом",
    tags: "пустой бассейн стекло металлокаркас красный луч щель чаша",
  },
] as const;
export type LiveKey = (typeof liveLocations)[number]["key"];
export function isLive(key: string | number): key is LiveKey {
  return liveLocations.some((site) => site.key === key);
}
export function liveLabel(key: LiveKey) {
  const i = liveLocations.findIndex((entry) => entry.key === key);
  const entry = liveLocations[i];
  return (
    "L" +
    String(i + 1).padStart(2, "0") +
    ("draft" in entry && entry.draft ? " · Эскиз" : "")
  );
}
export function matchLive(query: string) {
  const q = query.toLowerCase().trim().replaceAll("ё", "е");
  return liveLocations.filter((entry) =>
    (
      "boiler room live бойлер рум волоха voloha dj сет " +
      liveLabel(entry.key) +
      " " +
      entry.title +
      " " +
      entry.tags
    )
      .toLowerCase()
      .replaceAll("ё", "е")
      .includes(q),
  );
}
