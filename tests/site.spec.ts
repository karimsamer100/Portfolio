import { expect, test } from '@playwright/test';

test.describe('portfolio', () => {
  test('loads without errors or horizontal overflow', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Karim');
    await page.waitForTimeout(2300);
    for (const id of ['about', 'work', 'experience', 'learning', 'contact']) {
      await page.evaluate((id) => document.getElementById(id)!.scrollIntoView(), id);
      await page.waitForTimeout(150);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('prioritizes the hero portrait request', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#portrait img')).toHaveAttribute('fetchpriority', 'high');
  });

  test('outbound links are filled and never expose a phone number', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('a[data-link]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs.every((h) => h.startsWith('https://'))).toBe(true);
    await expect(page.locator('#mail')).toHaveText('karimsamer100@gmail.com');
    expect(await page.content()).not.toMatch(/\+20|557\s?7218/);
  });

  test('no internal placeholder copy is published', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    const text = await page.evaluate(() => document.body.textContent ?? '');
    expect(text).not.toMatch(/to confirm|todo|lorem/i);
  });

  test('a project chapter has its own link, and Back closes it', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').first().click();
    const viewer = page.locator('#viewer');
    await expect(viewer).toBeVisible();
    await expect(page).toHaveURL(/#project\/drrepo$/);
    await page.locator('#viewer .next').first().click();
    await expect(page).toHaveURL(/#project\/sirengrid$/);
    await page.goBack();
    await expect(viewer).toBeHidden();
    await expect(page).not.toHaveURL(/#project/);
  });

  test('opening a project or certificate link lands inside its viewer', async ({ page }) => {
    await page.goto('/#project/mnist');
    await expect(page.locator('#viewer')).toBeVisible();
    await expect(page.locator('#viewer')).toHaveAttribute('aria-label', 'MNIST from scratch');
    await page.locator('#vClose').click();
    await expect(page.locator('#viewer')).toBeHidden();
    await expect(page).not.toHaveURL(/#project/);
    await page.goto('/#certificate/pytorch-fundamentals');
    await expect(page.locator('#cviewer')).toBeVisible();
    await expect(page.locator('#cvTitle')).toHaveText('PyTorch: Fundamentals');
  });

  test('project rows open chapters and Escape restores focus', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    const rows = page.locator('.row');
    await expect(rows).toHaveCount(5);
    await rows.nth(3).focus();
    await page.keyboard.press('Enter');
    const viewer = page.locator('#viewer');
    await expect(viewer).toBeVisible();
    await expect(viewer).toHaveAttribute('aria-label', 'Customer Support RAG');
    await expect(page.locator('#vClose')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(rows.nth(3)).toBeFocused();
  });

  test('project viewer keeps Tab focus inside its active dialog', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').first().click();
    await expect(page.locator('#viewer')).toBeVisible();

    await page.locator('#vClose').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('.proj:not([hidden]) .next')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#vClose')).toBeFocused();
  });

  test('project viewer inerts every page-level sibling while open', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      const escapeHatch = document.createElement('button');
      escapeHatch.id = 'escapeHatch';
      escapeHatch.textContent = 'Page control';
      document.body.append(escapeHatch);
    });
    await page.locator('.row').first().click();
    await expect(page.locator('#escapeHatch')).toHaveJSProperty('inert', true);
    await page.locator('#escapeHatch').focus();
    await expect(page.locator('#vClose')).toBeFocused();
  });

  test('chapter scenes animate with scroll inside the viewer', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').nth(2).click();
    await page.waitForTimeout(1000);
    await page.evaluate(() => {
      const v = document.getElementById('viewer')!;
      const s = v.querySelector<HTMLElement>('.proj:not([hidden]) .proj-scene')!;
      v.scrollTop = s.offsetHeight - innerHeight;
    });
    await page.waitForTimeout(300);
    await expect(page.locator('.proj:not([hidden]) .big').first()).toContainText('1,000');
  });

  test('project visuals initialize only when their chapter is opened', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await expect(page.locator('#viewer .field-cv')).toHaveCount(0);
    await expect(page.locator('#viewer .pixel')).toHaveCount(0);

    await page.locator('.row').nth(3).click();
    await expect(page.locator('.proj:not([hidden]) .field-cv')).toHaveCount(1);
    await expect(page.locator('#viewer .pixel')).toHaveCount(0);
  });

  test('a failed project chapter does not break the viewer or other chapters', async ({ page }) => {
    await page.addInitScript(() => {
      const NativeResizeObserver = window.ResizeObserver;
      window.ResizeObserver = class extends NativeResizeObserver {
        observe(target: Element, options?: ResizeObserverOptions) {
          if (target.classList.contains('shot')) throw new Error('Simulated chapter mount failure');
          super.observe(target, options);
        }
      };
    });
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').first().click();
    await expect(page.locator('.proj:not([hidden]) [role="status"]')).toContainText('could not load');
    await page.keyboard.press('Escape');
    await expect(page.locator('#viewer')).toBeHidden();

    await page.locator('.row').nth(2).click();
    await expect(page.locator('.proj:not([hidden]) .big').first()).toBeVisible();
  });

  test('a missing canvas context falls back without poisoning reduced-motion chapters', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript({
      content: `{
        const nativeGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (...args) {
          if (this.classList.contains('field-cv')) return null;
          return nativeGetContext.apply(this, args);
        };
      }`,
    });
    await page.goto('/');
    await page.locator('.row').nth(3).click();
    await expect(page.getByRole('status')).toContainText('could not load');
    await page.keyboard.press('Escape');

    await page.locator('.row').nth(2).click();
    await expect(page.locator('.proj:not([hidden]) .big').first()).toBeVisible();
    await expect(page.locator('#vClose')).toBeFocused();
  });

  test('a partial MNIST mount exposes an accessible fallback', async ({ page }) => {
    await page.addInitScript({
      content: `CanvasRenderingContext2D.prototype.getImageData = function () { throw new Error('Simulated raster failure'); };`,
    });
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').nth(4).click();
    await expect(page.getByRole('status')).toContainText('could not load');
  });

  test('DrRepo scroll updates do not reread its architecture layout', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').first().click();
    await page.waitForTimeout(1000);
    const reads = await page.evaluate(async () => {
      const shot = document.querySelector<HTMLElement>('.proj:not([hidden]) .shot:last-child')!;
      const image = shot.firstElementChild as HTMLElement;
      const imageHeight = image.offsetHeight;
      const shotHeight = shot.clientHeight;
      let count = 0;
      Object.defineProperty(image, 'offsetHeight', { configurable: true, get: () => (count++, imageHeight) });
      Object.defineProperty(shot, 'clientHeight', { configurable: true, get: () => (count++, shotHeight) });
      const viewer = document.getElementById('viewer')!;
      viewer.scrollTop = viewer.scrollHeight - innerHeight;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return count;
    });
    expect(reads).toBe(0);
  });

  test('viewer scroll reads each visible scene rectangle once per frame', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').first().click();
    await page.waitForTimeout(1000);
    const reads = await page.evaluate(async () => {
      const scene = document.querySelector<HTMLElement>('.proj:not([hidden]) .proj-scene')!;
      const getRect = scene.getBoundingClientRect.bind(scene);
      let count = 0;
      scene.getBoundingClientRect = () => (count++, getRect());
      const viewer = document.getElementById('viewer')!;
      viewer.scrollTop = viewer.scrollHeight - innerHeight;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return count;
    });
    expect(reads).toBeLessThanOrEqual(1);
  });

  test('mobile project view keeps the project summary readable', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').nth(2).click();
    await expect(page.locator('.proj:not([hidden]) .w-sub')).toBeVisible();
  });

  test('short landscape project view keeps its controls inside the viewport', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'Viewport-specific desktop layout check');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').first().click();
    await page.waitForTimeout(1000);
    const modes = await page.locator('.proj:not([hidden]) .modes').boundingBox();
    expect(modes).not.toBeNull();
    expect(modes!.y + modes!.height).toBeLessThanOrEqual(390);
  });

  test('short landscape Experience photos stay clear of chrome and inside the stage', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'Viewport-specific desktop layout check');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.evaluate(() => {
      const section = document.getElementById('experience')!;
      scrollTo(0, section.offsetTop + (section.offsetHeight - innerHeight) * 0.5);
    });
    await page.waitForTimeout(750);
    const bounds = await page.locator('#experience .pic').evaluateAll((pictures) =>
      pictures
        .filter((picture) => Number(getComputedStyle(picture.closest('.stop')!).opacity) > 0.1)
        .map((picture) => {
          const rect = picture.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom };
        }),
    );
    expect(bounds.length).toBeGreaterThan(0);
    expect(Math.min(...bounds.map((box) => box.top))).toBeGreaterThanOrEqual(54);
    expect(Math.max(...bounds.map((box) => box.bottom))).toBeLessThanOrEqual(390);
  });

  test('600px-high project view keeps its chapter controls visible', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'Viewport-specific desktop layout check');
    await page.setViewportSize({ width: 1024, height: 600 });
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').first().click();
    await page.waitForTimeout(1000);
    const modes = await page.locator('.proj:not([hidden]) .modes').boundingBox();
    const screen = await page.locator('.proj:not([hidden]) .screen').boundingBox();
    expect(modes).not.toBeNull();
    expect(screen).not.toBeNull();
    expect(modes!.y + modes!.height).toBeLessThanOrEqual(600);
    expect(screen!.y + screen!.height).toBeLessThanOrEqual(600);
  });

  test('every project composition fits the 844px landscape stage', async ({ page }) => {
    test.skip(test.info().project.name !== 'desktop', 'Viewport-specific desktop layout check');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto('/');
    await page.waitForTimeout(2300);
    for (let i = 0; i < 5; i++) {
      await page.locator('.row').nth(i).click();
      await page.waitForTimeout(950);
      await page.evaluate(() => {
        const viewer = document.getElementById('viewer')!;
        const scene = viewer.querySelector<HTMLElement>('.proj:not([hidden]) .proj-scene')!;
        viewer.scrollTop = (scene.offsetHeight - innerHeight) * 0.45;
      });
      await page.waitForTimeout(250);
      for (const part of ['.w-copy', '.visual']) {
        const box = await page.locator(`.proj:not([hidden]) ${part}`).boundingBox();
        expect(box, `project ${i + 1} ${part}`).not.toBeNull();
        expect(box!.y, `project ${i + 1} ${part} top`).toBeGreaterThanOrEqual(54);
        expect(box!.y + box!.height, `project ${i + 1} ${part} bottom`).toBeLessThanOrEqual(390);
      }
      await page.keyboard.press('Escape');
      await expect(page.locator('#viewer')).toBeHidden();
    }
  });

});

test.describe('credentials', () => {
  test('a certificate opens in the viewer with its title as the heading', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    const tiles = page.locator('#shelves .tile');
    await expect(tiles).toHaveCount(9);
    await tiles.nth(3).scrollIntoViewIfNeeded();
    await tiles.nth(3).click();
    const viewer = page.locator('#cviewer');
    await expect(viewer).toBeVisible();
    await expect(page.locator('#cvTitle')).toHaveText('Responsible Innovation & Trustworthy AI');
    await expect(page.locator('#cvClose')).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#cvTitle')).toHaveText('Machine Learning Engineer track');
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();
    await expect(tiles.nth(4)).toBeFocused();
  });

  test('Coursera certificates link to their verification page; IELTS shows scores, never a scan', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('#shelves .tile').first().click();
    await expect(page.locator('#cvTitle')).toHaveText('Applied Machine Learning in Python');
    await expect(page.locator('#cvVerify')).toHaveAttribute('href', 'https://coursera.org/verify/ISG1QZXWRCOT');
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#cvTitle')).toHaveText('IELTS Academic 7.5');
    await expect(page.locator('#cvVerify')).toBeHidden();
    const card = page.locator('.cv-card[aria-hidden="false"]');
    await expect(card.locator('img')).toHaveCount(0);
    await expect(card).toContainText('Listening 8');
    await expect(page.locator('#shelves')).not.toContainText('Machine Learning Specialization');
  });

  test('certificate viewer keeps Tab focus inside its active dialog', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('#shelves .tile').first().click();
    await expect(page.locator('#cviewer')).toBeVisible();

    await page.locator('#cvClose').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(page.locator('#cvNext')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('#cvClose')).toBeFocused();
  });

  test('certificate swipe cancellation clears the pending gesture', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('#shelves .tile').first().click();
    const stage = page.locator('#cvStage');
    await stage.dispatchEvent('pointerdown', { clientX: 300 });
    await stage.dispatchEvent('pointercancel');
    await stage.dispatchEvent('pointerup', { clientX: 100 });
    await expect(page.locator('#cvTitle')).toHaveText('Applied Machine Learning in Python');
  });

  test('SirenGrid chapter loads its map lazily', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').nth(1).click();
    await expect(page.locator('.proj:not([hidden]) .map .ma')).toHaveCount(1);
  });

  test('SirenGrid reports a map loading failure without breaking the chapter', async ({ page }) => {
    await page.route('**/nasr-city-*.json', (route) => route.abort());
    await page.goto('/');
    await page.waitForTimeout(2300);
    await page.locator('.row').nth(1).click();
    await expect(page.locator('.proj:not([hidden]) .map-status')).toContainText('Map unavailable');
    await expect(page.locator('#vClose')).toBeFocused();
  });
});

test.describe('contact', () => {
  test('copy feedback is announced and resets', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.resolve() } });
    });
    const copy = page.locator('#copyMail');
    await expect(copy).toHaveAttribute('aria-live', 'polite');
    await copy.click();
    await expect(copy).toHaveText('Copied');
    await expect(copy).toHaveText('Copy address', { timeout: 3500 });
  });
});

test.describe('reduced motion', () => {
  test('everything is readable without animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/rm/);
    await expect(page.locator('.stop.off')).toHaveCount(0);
    await expect(page.locator('.stop')).toHaveCount(8);
    const opacities = await page.locator('#statement span').evaluateAll((s) => s.map((e) => getComputedStyle(e).opacity));
    expect(opacities.every((o) => o === '1')).toBe(true);
  });
});
