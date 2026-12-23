// Les images du jardin (objets, fleurs) et leur géométrie, partagées par le hub et le grand jardin.
import scene from './jardin/jardin.json';

export interface Sprite { w: number; h: number; ax: number; ay: number; corps: number[]; toile?: number[] }

export const SRC: Record<string, string> = {};
for (const [path, url] of Object.entries(import.meta.glob<string>('./jardin/*.webp', { eager: true, import: 'default' }))) {
  SRC[path.slice('./jardin/'.length, -'.webp'.length)] = url;
}
export const SPRITES = scene.objets as Record<string, Sprite>;
