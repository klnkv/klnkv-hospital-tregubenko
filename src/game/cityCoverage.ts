// Source-code coverage, not artistic completion or QA.
export const expansionIds = [7, 8, 10, 17, 18, 19, 25] as const;
export type ExpansionId = (typeof expansionIds)[number];
export const isExpansionId = (id: number): id is ExpansionId =>
  (expansionIds as readonly number[]).includes(id);
const originalCityIds = [3, 4, 5, 6, 9, 11, 15, 26, 30] as const;
export function citySetKey(id: number): string | undefined {
  if (id === 1) return "";
  if (id === 2) return "F1-DINING";
  if (isExpansionId(id) || (originalCityIds as readonly number[]).includes(id)) return String(id);
}
export function modelStage(id: number): "existing" | "blockout" | "network" | "not-indexed" {
  if (id === 31) return "network";
  if (isExpansionId(id)) return "blockout";
  if (citySetKey(id) !== undefined) return "existing";
  return "not-indexed";
}
export function modelStageLabel(id: number) {
  const stage = modelStage(id);
  return stage === "existing" ? "3D · модель в коде"
    : stage === "blockout" ? "3D · эскиз"
    : stage === "network" ? "Сеть переходов"
    : "Без отдельной городской сцены";
}

export const expansionCameras: Record<ExpansionId, { eye: [number, number, number]; aim: [number, number, number] }> = {
  7: { eye: [0, 1.65, 9], aim: [-5, 3, -7] },
  8: { eye: [2, 1.65, 10], aim: [-3, 2, -7] },
  10: { eye: [0, 1.65, 10], aim: [0, 2.8, -7] },
  17: { eye: [0, 3.05, 13], aim: [0, 3, -10] },
  18: { eye: [3.5, 3.05, 10], aim: [1, 3, -10] },
  19: { eye: [0, 1.65, 10], aim: [-5, 2, -7] },
  25: { eye: [0, 1.65, 8], aim: [-6, 0.3, -8] },
};
