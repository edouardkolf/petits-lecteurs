// Hub et navigation (docs/specs/HUB.md §2, §3, §6.3, §8.2). Utilise les aides communes de nav.ts
// (arbitrage A11).
import { test, expect, type Page } from '@playwright/test';
import { backToHub, chooseProfile, enterMap, openMap, profileCard } from './nav';
import { ensureFakeVoice, finishOnboarding, skipDemo } from './reading-helpers';

const PARENT_PIN = '1234';

let jsErrors: string[] = [];
let consoleErrors: string[] = [];

test.beforeEach(async ({ page }) => {
  jsErrors = [];
  consoleErrors = [];
  page.on('pageerror', (err) => jsErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
});

test.afterEach(() => {
  expect(jsErrors, `Erreur(s) JS non interceptée(s) sur la page :\n${jsErrors.join('\n')}`).toEqual([]);
  expect(consoleErrors, `console.error émis par la page :\n${consoleErrors.join('\n')}`).toEqual([]);
});

async function enterPin(page: Page, pin: string): Promise<void> {
  for (const digit of pin) {
    await page.getByTestId(`pin-key-${digit}`).click();
  }
}

/** Premier lancement : code parent 1234, puis un enfant. */
async function onboardWithChild(page: Page, name: string): Promise<void> {
  await ensureFakeVoice(page);
  await page.goto('/');
  await skipDemo(page);

  await expect(page.getByText('Créer le code parent')).toBeVisible();
  await enterPin(page, PARENT_PIN);
  await expect(page.getByText('Confirme le code')).toBeVisible();
  await enterPin(page, PARENT_PIN);

  await page.locator('input[name=name]').fill(name);
  await page.getByTestId('save-child').click();

  await finishOnboarding(page);
}

async function longPressClock(page: Page, locator: ReturnType<Page['getByTestId']>, ms: number): Promise<void> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Élément introuvable pour simuler un appui long.');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.clock.runFor(ms);
  await page.mouse.up();
}

// ==================== 1. Hub : la carte de l'aventure et les mini-jeux ====================

test('hub : carte, coloriage, dessin, memory, ranger, labyrinthe et robot sont des objets du jardin, sans texte visible, sans cadenas', async ({ page }) => {
  await onboardWithChild(page, 'Alice');
  await chooseProfile(page, 'Alice');

  const hub = page.getByTestId('hub');
  await expect(hub).toBeVisible();
  await expect(hub.getByTestId('hub-tile-map')).toBeVisible();
  for (const id of ['coloring', 'drawing', 'memory', 'order', 'maze', 'robot']) await expect(hub.getByTestId(`hub-tile-${id}`)).toBeVisible();
  // La lecture est l'aventure (la cabane), jamais un objet de jeu libre ; aucun jeu de Petits Malins.
  for (const id of ['reading', 'dictation', 'tictactoe', 'hangman', 'guess-number', 'code-breaker']) {
    await expect(hub.getByTestId(`hub-tile-${id}`)).toHaveCount(0);
  }
  await expect(hub.locator('.garden-place')).toHaveCount(9); // la cabane, le panneau de la carte, l'arche des jardins et six mini-jeux
  await expect(hub.getByTestId('hub-tile-map')).toHaveAttribute('data-place', 'enseigne');
  await expect(page.getByTestId('parent-access')).toHaveCount(0);
  await expect(hub).toHaveText(''); // aucun texte visible (règle 2, HUB.md §3)
  // Chaque objet se touche : au moins 72 px, entièrement à l'écran, y compris sur le plus petit téléphone (JARDIN.md §3).
  await page.setViewportSize({ width: 360, height: 640 });
  // Le décor se recale juste après le changement de taille : on réessaie jusqu'à ce qu'il soit posé.
  await expect(async () => {
    for (const place of await hub.locator('.garden-place').all()) {
      const box = (await place.boundingBox())!;
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(72);
      expect(box.x).toBeGreaterThanOrEqual(-1);
      expect(box.y).toBeGreaterThanOrEqual(-1);
      expect(box.x + box.width).toBeLessThanOrEqual(361);
      expect(box.y + box.height).toBeLessThanOrEqual(641);
    }
  }).toPass({ timeout: 5000 });
  const scrolls = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight);
  expect(scrolls).toBe(false);

  // Le panneau mène à la même carte que la cabane.
  await hub.getByTestId('hub-map-sign').click();
  await expect(page.locator('.screen--map')).toBeVisible();
  await backToHub(page);

  // Carte → maison → hub.
  await openMap(page);
  await backToHub(page);
  await expect(page.getByTestId('hub')).toBeVisible();

  // Avatar → profils.
  await page.getByTestId('hub-to-profiles').click();
  await expect(profileCard(page, 'Alice')).toBeVisible();
});

// ==================== 3. Historique : maison remonte sans empiler ====================

test('historique : carte → maison → retour Android donne les profils ; jeu → retour donne le hub', async ({ page }) => {
  await onboardWithChild(page, 'Timéo');
  await enterMap(page, 'Timéo');
  await backToHub(page);
  await page.goBack();
  await expect(profileCard(page, 'Timéo')).toBeVisible();

  await chooseProfile(page, 'Timéo');
  await page.getByTestId('hub-tile-memory').click();
  await expect(page).toHaveURL(/#\/memory$/);
  await page.goBack();
  await expect(page.getByTestId('hub')).toBeVisible();
});

// ==================== 4. Route de jeu non visible ou retirée : redirection au hub ====================

test('#/reading saisi à la main (sans niveau) mène à la carte d’aventure', async ({ page }) => {
  await onboardWithChild(page, 'Alice');
  await chooseProfile(page, 'Alice');

  await page.evaluate(() => {
    window.location.hash = '#/reading';
  });
  await expect(page.getByTestId('adventure-map')).toBeVisible();
  await expect(page).toHaveURL(/#\/map$|#\/reading$/);
});

// ==================== 5. Verrou sur le hub, écran de fin, +5 minutes → hub ====================

test('verrou sur le hub : écran de fin immédiat, +5 minutes ramène au hub', async ({ page }) => {
  test.slow();
  await page.clock.install();
  await onboardWithChild(page, 'Alice');
  await chooseProfile(page, 'Alice');
  await expect(page.getByTestId('hub')).toBeVisible();

  await page.clock.runFor('15:05'); // dépasse les 15 min de session par défaut
  await expect(page.getByTestId('lock-parent')).toBeVisible();

  await longPressClock(page, page.getByTestId('lock-parent'), 2100);
  await expect(page.getByText('Code parent', { exact: true })).toBeVisible();
  await enterPin(page, PARENT_PIN);
  await expect(page.getByTestId('grant-5')).toBeVisible();
  await page.getByTestId('grant-5').click();

  await expect(page.getByTestId('hub')).toBeVisible();
});
