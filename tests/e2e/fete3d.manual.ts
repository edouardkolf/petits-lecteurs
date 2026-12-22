// Fête en 3D dans l'app construite, avec une 3D logicielle : NON exécuté par la suite normale (trop lent sans carte
// graphique, l'app choisirait la fête simple). L'horloge des images est truquée pour que l'app croie tourner à 50 images/s.
//   SHOTS_DIR=/chemin npx playwright test --config <config avec testMatch /fete3d\.manual\.ts/>
import { test, expect } from '@playwright/test';
import { chooseProfile } from './nav';
import { finishEnd, installFakeVoice, onboardMs, openReading, playFullSession, startCurrentLevel } from './reading-helpers';

const DIR = process.env.SHOTS_DIR ?? 'test-results/fete3d';

test('la fête du premier niveau se joue en 3D, puis on repart à la carte', async ({ page }) => {
  test.setTimeout(400_000);
  page.setDefaultTimeout(20_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext as (this: HTMLCanvasElement, k: string, o?: object) => unknown;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, o?: object) {
      return get.call(this, k, o && { ...o, failIfMajorPerformanceCaveat: false });
    } as typeof HTMLCanvasElement.prototype.getContext;
    const param = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (k: number): unknown {
      return k === 37446 ? 'essai' : param.call(this, k); // cache que la 3D est logicielle
    };
    let clock = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf(() => cb((clock += 20)));
  });
  await installFakeVoice(page, 'fr');
  await onboardMs(page, 'Alice');
  await chooseProfile(page, 'Alice');
  await openReading(page);
  await startCurrentLevel(page);
  await playFullSession(page);
  const party = page.getByTestId('reading-celebration');
  await expect(party).toHaveAttribute('data-mode', 'live', { timeout: 60_000 });
  await page.screenshot({ path: `${DIR}/fete-1.png` });
  await page.waitForTimeout(12_000);
  await page.screenshot({ path: `${DIR}/fete-2.png` });
  await party.click();
  await expect(page.getByTestId('reading-end-continue')).toBeVisible();
  await page.waitForTimeout(8000);
  await page.screenshot({ path: `${DIR}/fete-3.png` });
  await finishEnd(page);
  await expect(page.locator('canvas.cel__canvas')).toHaveCount(0);
  expect(errors).toEqual([]);
});
