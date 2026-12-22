// Feuille de dessin en cours, une par enfant (docs/specs/DESSIN.md §4). En localStorage, hors de la base : ce n'est ni
// une partie ni une statistique, et la base garde ainsi son schéma. Jamais exportée. Texte opaque pour le socle.
// Stockage plein ou bloqué : le dessin reste à l'écran, il n'est simplement pas gardé.
import { SANDBOX_DB_NAME, resolveDbName } from './db';

function prefix(dbName: string): string {
  return `${dbName}:sketch:`;
}

export function loadSketch(profileId: string): string | null {
  try {
    return localStorage.getItem(prefix(resolveDbName()) + profileId);
  } catch {
    return null;
  }
}

export function saveSketch(profileId: string, sketch: string): void {
  try {
    localStorage.setItem(prefix(resolveDbName()) + profileId, sketch);
  } catch {
    /* voir l'en-tête */
  }
}

/** À la suppression d'un enfant. */
export function deleteSketch(profileId: string): void {
  try {
    localStorage.removeItem(prefix(resolveDbName()) + profileId);
  } catch {
    /* rien à effacer */
  }
}

/** Avec la base du mode test : efface ses feuilles, jamais les vraies. */
export function deleteSandboxSketches(): void {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix(SANDBOX_DB_NAME)))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    /* rien à effacer */
  }
}
