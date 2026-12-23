// Les quatre jardins (docs/specs/JARDIN.md) : l'arche du hub, la vue d'ensemble, puis chaque jardin de près.
import { test, expect } from '@playwright/test';
import { chooseProfile } from './nav';
import { installFakeVoice, onboardMs, readReadings, spokenTexts } from './reading-helpers';

let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

test('au tout début : l’arche mène aux quatre jardins, un seul est ouvert, toucher sa pousse ne fait pas quitter le jardin', async ({ page }) => {
  await installFakeVoice(page, 'fr');
  await onboardMs(page, 'Lou');
  await chooseProfile(page, 'Lou');
  await page.getByTestId('garden-gate').click();
  await expect(page.getByTestId('garden-view')).toHaveAttribute('data-open', '1');
  await expect(page.locator('.gd-view__garden')).toHaveCount(4);
  for (const garden of await page.locator('.gd-view__garden').all()) await expect(garden).toBeInViewport({ ratio: 0.9 });
  await expect(page.getByTestId('garden-1')).toHaveAttribute('data-state', 'closed');
  await page.getByTestId('garden-1').click({ force: true }); // aria-disabled : la brume frémit, on reste là
  await expect(page.getByTestId('garden-view')).toBeVisible();

  await page.getByTestId('garden-0').click();
  await expect(page.getByTestId('big-garden')).toHaveAttribute('data-world', 'forest');
  await expect(page.getByTestId('garden-flower')).toHaveCount(0);
  await expect(page.getByTestId('garden-sprout')).toBeInViewport();
  await page.getByTestId('garden-sprout').click();
  await expect(page.getByTestId('garden-sprout').locator('.gd-sprite--hop')).toHaveCount(1);
  await page.waitForTimeout(800);
  await expect(page.getByTestId('big-garden')).toBeVisible();
  await expect(page.getByTestId('garden-bubble')).toHaveCount(0);
  await page.getByTestId('to-gardens').click();
  await page.getByTestId('to-hub').click();
  await expect(page.getByTestId('hub')).toBeVisible();

  // Un jardin fermé ne s'ouvre pas non plus par son adresse.
  await page.evaluate(() => { location.hash = '#/garden/3'; });
  await expect(page.getByTestId('garden-view')).toBeVisible();
});

test('jardins bien avancés : on entre, les fleurs parlent, on ressort ; rien n’est enregistré', async ({ page }) => {
  await installFakeVoice(page, 'fr');
  await onboardMs(page, 'Lou', 5);
  await chooseProfile(page, 'Lou');
  // Le potager du hub n'est jamais vide, même au-delà de ses 40 trous ; il mène aussi aux jardins.
  expect(Number(await page.getByTestId('garden-bed').getAttribute('data-first'))).toBeGreaterThan(0);
  await page.getByTestId('garden-bed').click();
  await expect(page.getByTestId('garden-view')).toHaveAttribute('data-open', '4');
  for (const w of [0, 1, 2]) await expect(page.getByTestId(`garden-${w}`)).toHaveAttribute('data-blooms', '26');

  await page.getByTestId('garden-0').click();
  const flowers = page.getByTestId('garden-flower');
  await expect(flowers).toHaveCount(26);
  const box = (await flowers.first().boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(72);

  // Une lettre : son mot repère d'abord, un autre mot ensuite.
  const flowerA = page.locator('[data-level="sound-a"]');
  const bubble = page.getByTestId('garden-bubble');
  await flowerA.click();
  await expect(bubble).toHaveAttribute('data-glyph', 'A');
  await expect(bubble).toHaveAttribute('data-pictures', 'avion');
  await expect.poll(() => spokenTexts(page)).toContain('avion');
  await flowerA.click();
  await expect(bubble).toHaveCount(1);
  await expect(bubble).not.toHaveAttribute('data-pictures', 'avion');
  await expect(bubble).toHaveCount(0, { timeout: 8000 });

  // Sortie : la vue, un autre jardin, puis le retour Android remonte pas à pas jusqu'au hub.
  await page.getByTestId('to-gardens').click();
  await page.getByTestId('garden-3').click();
  await expect(page.getByTestId('big-garden')).toHaveAttribute('data-world', 'clouds');
  await expect(page.getByTestId('garden-sprout')).toBeInViewport();
  await page.goBack();
  await expect(page.getByTestId('garden-view')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('hub')).toBeVisible();
  expect(await readReadings(page)).toHaveLength(0);
});
