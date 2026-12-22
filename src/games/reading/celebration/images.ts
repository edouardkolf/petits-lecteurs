// Images en relief des fêtes (relief/*.webp, voir art/fetes) : adresses et préchargement.
const urls = import.meta.glob<string>('./relief/*.webp', { eager: true, query: '?url', import: 'default' });

export const imageUrl = (id: string): string | undefined => urls[`./relief/${id}.webp`];

/** Remplace les repères `{id}` des adresses d'images par leur URL. */
export function withImages(svg: string): string {
  return svg.replace(/href="\{([\w-]+)\}"/g, (_m, id: string) => `href="${imageUrl(id) ?? ''}"`);
}

/** Attend que toutes les images d'une scène soient prêtes : la fête ne démarre pas sur un décor à trous. */
export async function preloadImages(svg: string, timeoutMs = 1500): Promise<void> {
  const list = new Set([...svg.matchAll(/href="([^"#]+)"/g)].map((m) => m[1] as string));
  const all = Promise.all(
    [...list].map((src) => {
      const img = new Image();
      img.src = src;
      return img.decode?.().catch(() => undefined);
    }),
  );
  await Promise.race([all, new Promise((done) => window.setTimeout(done, timeoutMs))]);
}
