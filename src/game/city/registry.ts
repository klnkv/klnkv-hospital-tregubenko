export const cityScenes = { 3: () => import('./district03') } as const;
export const hasCityScene = (id: number): id is keyof typeof cityScenes => Object.prototype.hasOwnProperty.call(cityScenes,id);
