// Le grand jardin (docs/specs/JARDIN.md §3) : toutes les fleurs gagnées, à revoir, à écouter et à montrer.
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

test('au tout début : le potager ouvre le jardin, la pousse mène à la carte', async ({ page }) => {
  await installFakeVoice(page, 'fr');
  await onboardMs(page, 'Lou');
  await chooseProfile(page, 'Lou');
  await page.getByTestId('garden-bed').click();
  const garden = page.getByTestId('big-garden');
  await expect(garden).toHaveAttribute('data-parcels', '1');
  await expect(page.getByTestId('garden-flower')).toHaveCount(0);
  await expect(page.getByTestId('garden-sprout')).toBeInViewport();
  await page.getByTestId('garden-sprout').click();
  await expect(page.getByTestId('adventure-map')).toBeVisible();
  await page.getByTestId('to-hub').click();
  await expect(page.getByTestId('hub')).toBeVisible();
});

test('jardin bien avancé : plusieurs parcelles, les fleurs parlent, rien n’est enregistré', async ({ page }) => {
  await installFakeVoice(page, 'fr');
  await onboardMs(page, 'Lou', 5);
  await chooseProfile(page, 'Lou');
  // Le potager du hub n'est jamais vide, même au-delà de ses 40 trous.
  expect(Number(await page.getByTestId('garden-bed').getAttribute('data-first'))).toBeGreaterThan(0);
  expect(Number(await page.getByTestId('garden-bed').getAttribute('data-blooms'))).toBeGreaterThan(40);
  await page.getByTestId('garden-bed').click();
  await expect(page.getByTestId('big-garden')).toHaveAttribute('data-parcels', '4');
  const flowers = page.getByTestId('garden-flower');
  await expect(flowers.last()).toBeAttached();
  expect(await flowers.count()).toBeGreaterThan(40);
  await expect(page.getByTestId('garden-sprout')).toBeInViewport(); // on arrive devant la dernière fleur, la pousse à côté
  const box = (await flowers.first().boundingBox())!;
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(72);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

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

  expect(await readReadings(page)).toHaveLength(0);
  await page.getByTestId('to-hub').click();
  await expect(page.getByTestId('hub')).toBeVisible();
});
