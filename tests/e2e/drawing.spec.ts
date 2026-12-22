// Dessin libre (docs/specs/DESSIN.md) : tracer, tamponner, gommer, annuler, changer de feuille, retrouver son dessin.
import { test, expect, type Page } from '@playwright/test';
import { backToHub, chooseProfile } from './nav';
import { ensureFakeVoice, finishOnboarding, skipDemo } from './reading-helpers';

let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
});
test.afterEach(() => {
  expect(errors).toEqual([]);
});

async function openDrawing(page: Page): Promise<void> {
  await ensureFakeVoice(page);
  await page.goto('/');
  await skipDemo(page);
  for (let i = 0; i < 2; i += 1) {
    await expect(page.getByText(i === 0 ? 'Créer le code parent' : 'Confirme le code')).toBeVisible();
    for (const digit of '1234') await page.getByTestId(`pin-key-${digit}`).click();
  }
  await page.locator('input[name=name]').fill('Mila');
  await page.getByTestId('save-child').click();
  await finishOnboarding(page);
  await chooseProfile(page, 'Mila');
  await page.getByTestId('hub-tile-drawing').click();
  await expect(page.getByTestId('drawing')).toBeVisible();
}

/** Point de l'écran pour une position dans la feuille, de 0 à 1. */
async function at(page: Page, fx: number, fy: number): Promise<{ x: number; y: number }> {
  const box = await page.getByTestId('draw-canvas').boundingBox();
  if (!box) throw new Error('feuille absente');
  return { x: box.x + box.width * fx, y: box.y + box.height * fy };
}

async function stroke(page: Page, ...points: [number, number][]): Promise<void> {
  const [first, ...rest] = points;
  const start = await at(page, ...(first as [number, number]));
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (const p of rest) {
    const { x, y } = await at(page, ...p);
    await page.mouse.move(x, y, { steps: 8 });
  }
  await page.mouse.up();
}

/** Couleur [r, g, b, a] de la feuille à une position de 0 à 1. */
function pixel(page: Page, fx: number, fy: number): Promise<number[]> {
  return page.getByTestId('draw-canvas').evaluate(
    (el, [x, y]) => {
      const c = el as HTMLCanvasElement;
      return [...(c.getContext('2d') as CanvasRenderingContext2D).getImageData(c.width * (x as number), c.height * (y as number), 1, 1).data];
    },
    [fx, fy],
  );
}
const image = (page: Page) => page.getByTestId('draw-canvas').evaluate((el) => (el as HTMLCanvasElement).toDataURL());

const RED = [230, 57, 70, 255];
const BLUE = [29, 127, 216, 255];
const EMPTY = [0, 0, 0, 0];

test('tracer, changer de couleur, gommer, annuler geste par geste', async ({ page }) => {
  await openDrawing(page);
  await expect(page.getByTestId('drawing')).toHaveText(''); // aucun texte
  await expect(page.getByTestId('draw-undo')).toBeDisabled();
  await expect(page.getByTestId('draw-new')).toBeDisabled();

  await stroke(page, [0.1, 0.3], [0.9, 0.3]);
  expect(await pixel(page, 0.5, 0.3)).toEqual(BLUE);
  await page.getByTestId('ink-red').click();
  await stroke(page, [0.3, 0.1], [0.3, 0.9]);
  expect(await pixel(page, 0.3, 0.6)).toEqual(RED);

  await page.getByTestId('draw-eraser').click();
  await stroke(page, [0.7, 0.2], [0.7, 0.4]);
  expect(await pixel(page, 0.7, 0.3)).toEqual(EMPTY);

  await page.getByTestId('draw-undo').click();
  expect(await pixel(page, 0.7, 0.3)).toEqual(BLUE);
  await page.getByTestId('draw-undo').click();
  expect(await pixel(page, 0.3, 0.6)).toEqual(EMPTY);
  await page.getByTestId('draw-undo').click();
  expect(await pixel(page, 0.5, 0.3)).toEqual(EMPTY);
  await expect(page.getByTestId('draw-undo')).toBeDisabled();
});

test('tampons : posé où le doigt se lève ; une couleur choisie quitte la gomme', async ({ page }) => {
  await openDrawing(page);
  await page.getByTestId('draw-flip').click();
  await page.getByTestId('stamp-heart').click();
  await stroke(page, [0.2, 0.2], [0.6, 0.6]);
  await expect(page.getByTestId('drawing')).toHaveAttribute('data-ops', '1');
  expect((await pixel(page, 0.6, 0.6))[3]).toBe(255);
  expect(await pixel(page, 0.2, 0.2)).toEqual(EMPTY);

  await page.getByTestId('draw-eraser').click();
  await expect(page.getByTestId('stamp-heart')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('draw-flip').click();
  await expect(page.getByTestId('draw-eraser')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('ink-red').click();
  await stroke(page, [0.1, 0.1], [0.3, 0.1]);
  expect(await pixel(page, 0.2, 0.1)).toEqual(RED);
});

test('feuille neuve annulable ; le dessin est retrouvé après la maison et après un rechargement', async ({ page }) => {
  await openDrawing(page);
  await stroke(page, [0.1, 0.3], [0.9, 0.3]);
  await page.getByTestId('draw-flip').click();
  await stroke(page, [0.5, 0.7]);
  const before = await image(page);

  await page.getByTestId('draw-new').click();
  expect(await pixel(page, 0.5, 0.3)).toEqual(EMPTY);
  await page.getByTestId('draw-undo').click();
  const restored = await image(page);

  // Le vrai dessin est pendu dans le jardin : du bleu sur la feuille.
  await backToHub(page);
  const hung = () =>
    page.getByTestId('sketch-preview').evaluate((el) => {
      const c = el as HTMLCanvasElement;
      const d = (c.getContext('2d') as CanvasRenderingContext2D).getImageData(0, 0, c.width, c.height).data;
      for (let i = 0; i < d.length; i += 4) if (d[i] === 29 && d[i + 1] === 127 && d[i + 2] === 216 && d[i + 3] === 255) return true;
      return false;
    });
  await expect.poll(hung).toBe(true);
  await page.getByTestId('hub-tile-drawing').click();
  await expect.poll(() => image(page)).toBe(restored);
  expect((await pixel(page, 0.5, 0.7))[3]).toBe(255);
  expect(before.length).toBeGreaterThan(1000);

  await page.reload();
  await chooseProfile(page, 'Mila');
  await page.getByTestId('hub-tile-drawing').click();
  await expect.poll(() => image(page)).toBe(restored);
});

test('au doigt : une paume posée n’empêche pas de tracer, et l’écran ne défile pas', async ({ page }) => {
  await openDrawing(page);
  const cdp = await page.context().newCDPSession(page);
  const palm = await at(page, 0.8, 0.8);
  const from = await at(page, 0.2, 0.2);
  const to = await at(page, 0.2, 0.7);
  const touch = (type: string, points: { x: number; y: number; id: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: points });
  await touch('touchStart', [{ ...palm, id: 1 }]);
  await touch('touchStart', [{ ...palm, id: 1 }, { ...from, id: 2 }]);
  for (let i = 1; i <= 10; i += 1) {
    await touch('touchMove', [{ ...palm, id: 1 }, { x: from.x, y: from.y + ((to.y - from.y) * i) / 10, id: 2 }]);
  }
  await touch('touchEnd', []);
  expect(await pixel(page, 0.2, 0.5)).toEqual(BLUE);
  await expect(page.getByTestId('drawing')).toHaveAttribute('data-ops', '2');
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

for (const size of [{ width: 360, height: 640 }, { width: 412, height: 915 }]) {
  test(`${size.width} × ${size.height} : tout tient à l’écran, cibles de 54 px au moins`, async ({ page }) => {
    await page.setViewportSize(size);
    await openDrawing(page);
    for (const box of await page.locator('.drw-screen button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()))) {
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(53);
      expect(box.right).toBeLessThanOrEqual(size.width);
      expect(box.bottom).toBeLessThanOrEqual(size.height);
    }
    const sheet = await page.getByTestId('draw-canvas').boundingBox();
    expect(sheet?.height).toBeGreaterThan(size.height * 0.5);
    if (process.env.SHOTS) {
      await page.getByTestId('to-hub').click();
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${process.env.SHOTS}/hub-${size.width}.png` });
      await page.getByTestId('hub-tile-drawing').click();
      await stroke(page, [0.05, 0.8], [0.3, 0.72], [0.6, 0.8], [0.95, 0.74]);
      await page.getByTestId('ink-red').click();
      await stroke(page, [0.3, 0.35], [0.4, 0.2], [0.55, 0.3], [0.5, 0.5], [0.3, 0.35]);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${process.env.SHOTS}/encres-${size.width}.png` });
      await page.getByTestId('draw-flip').click();
      await page.getByTestId('stamp-unicorn').click();
      await stroke(page, [0.75, 0.6]);
      await page.getByTestId('stamp-sun').click();
      await stroke(page, [0.82, 0.16]);
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${process.env.SHOTS}/tampons-${size.width}.png` });
      await backToHub(page);
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${process.env.SHOTS}/jardin-${size.width}.png` });
    }
  });
}

test('pause de révision : au lever du doigt, jamais avant', async ({ page }) => {
  test.slow();
  await page.clock.install();
  await openDrawing(page);
  await stroke(page, [0.1, 0.3], [0.9, 0.3]);
  await page.clock.runFor('05:10');
  await expect(page.getByTestId('reading-pause')).toHaveCount(0);
  await stroke(page, [0.1, 0.5], [0.9, 0.5]);
  await expect(page.getByTestId('reading-pause')).toBeVisible();
  await expect(page.getByTestId('drawing')).toHaveAttribute('data-ops', '2');
});

test('fin du temps de jeu : le geste en cours se termine, puis écran de fin ; le dessin est gardé', async ({ page }) => {
  test.slow();
  await page.clock.install();
  await openDrawing(page);
  const start = await at(page, 0.2, 0.3);
  await page.clock.runFor('14:50');
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.clock.runFor('00:20');
  await expect(page.getByTestId('drawing')).toBeVisible();
  await page.mouse.move(start.x + 100, start.y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByTestId('lock-parent')).toBeVisible();
  const saved = await page.evaluate(() => Object.entries(localStorage).find(([key]) => key.includes(':sketch:'))?.[1]);
  expect(JSON.parse(saved ?? '[]')).toHaveLength(1);
});
