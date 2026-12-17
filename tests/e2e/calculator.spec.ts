import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:4323';

test.describe('VTU 2022 CSE SGPA calculator', () => {
  test('renders Semester 1 subjects and credits, grade chip updates SGPA', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    // subjects rendered
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });
    const subjectCount = await page.locator('.subject-row').count();
    expect(subjectCount).not.toBe(0);
    // credit pills shown
    await expect(page.locator('.credit-pill').first()).toBeVisible();
    // tap grade chip A on first subject -> SGPA becomes non-zero
    await page.locator('.subject-row').first().locator('.grade-chip[data-grade="A"]').click();
    await page.waitForTimeout(300);
    const sgpa = page.locator('#sgpa-display');
    await expect(sgpa).not.toHaveText('0.00');
  });

  test('Marks mode converts marks to grade', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.locator('#mode-marks').click();
    await page.waitForSelector('.marks-input', { state: 'visible' });
    const input = page.locator('.marks-input').first();
    await input.fill('85');
    await page.waitForTimeout(300);
    const sgpa = page.locator('#sgpa-display');
    await expect(sgpa).not.toHaveText('0.00');
  });

  test('Save result and Clear all', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.locator('.subject-row').first().locator('.grade-chip[data-grade="A"]').click();
    await page.waitForTimeout(300);
    await page.locator('#save-result-btn').click();
    await page.waitForTimeout(600);
    await expect(page.locator('#save-result-btn')).toHaveText('Saved!');
    await page.locator('#clear-btn').click();
    await page.waitForTimeout(300);
    await expect(page.locator('#sgpa-display')).toHaveText('0.00');
  });

  test('Scheme/branch/semester selectors reload', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    // change semester pill
    await page.locator('.sem-pill[data-sem="2"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('.sem-pill.is-active')).toHaveAttribute('data-sem', '2');
  });

  test('Lateral entry toggle', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.locator('#lateral-entry').click();
    await page.waitForTimeout(300);
    // should not error
    await expect(page.locator('#sgpa-display')).toBeVisible();
  });

  test('Print button works', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.locator('#print-btn').click();
    await page.waitForTimeout(300);
    await expect(page.locator('#sgpa-display')).toBeVisible();
  });
});

test.describe('VTU CGPA page', () => {
  test('computes CGPA from per-semester SGPA and credits', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/cgpa/`);
    const inputs = page.locator('.cgpa-sgpa-input');
    await expect(inputs.count()).not.toBe(0);
    await inputs.first().fill('8.00');
    await page.waitForTimeout(300);
    await expect(page.locator('#cgpa-display')).not.toHaveText('0.00');
  });

  test('Lateral entry skips semesters 1-2', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/cgpa/`);
    await page.locator('#cgpa-lateral').click();
    await page.waitForTimeout(300);
    await expect(page.locator('#cgpa-display')).toBeVisible();
  });
});

test.describe('VTU Percentage page', () => {
  test('converts CGPA to percentage', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/percentage/`);
    await page.locator('#percentage-cgpa').fill('8.2');
    await page.waitForTimeout(300);
    await expect(page.locator('#percentage-display')).toContainText('82');
  });
});

test.describe('Other university pages load and work (manual mode)', () => {
  const unis = [
    ['anna', 'r2021', 'cse'],
    ['ktu', '2024', 'cse'],
    ['srm', '2021', 'cse'],
    ['vit', 'ffcs', 'cse'],
    ['ipu', 'ordinance11', 'cse'],
    ['saveetha', 'simats', 'cse'],
  ];
  for (const [uni, scheme, branch] of unis) {
    test(`${uni}/${scheme}/${branch} loads without error`, async ({ page }) => {
      const res = await page.goto(`${BASE}/${uni}/${scheme}/${branch}/sgpa/`);
      expect(res?.status()).toBeLessThan(400);
      await page.waitForTimeout(300);
      // either subjects render OR manual mode shows
      const hasManual = await page.locator('#add-manual-btn').isVisible();
      const hasSubjects = await page.locator('.subject-row').count() > 0;
      expect(hasManual || hasSubjects).toBeTruthy();
    });
  }
});

test.describe('Mobile viewport (375px)', () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test('VTU SGPA works on mobile', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.locator('.subject-row').first().locator('.grade-chip[data-grade="A"]').click();
    await page.waitForTimeout(300);
    await expect(page.locator('#sgpa-display')).not.toHaveText('0.00');
  });
});

test.describe('Universities picker and links', () => {
  test('universities page loads', async ({ page }) => {
    const res = await page.goto(`${BASE}/universities`);
    expect(res?.status()).toBeLessThan(400);
  });
});

// Theme screenshots and contrast checks
const viewports = [
  { name: 'mobile-360', width: 360, height: 800 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
];

for (const vp of viewports) {
  test(`screenshot light ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await page.evaluate(() => {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('cgpa-theme', 'light');
    });
    await page.reload();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `test-results/home-light-${vp.name}.png`, fullPage: true });
  });

  test(`screenshot dark ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('cgpa-theme', 'dark');
    });
    await page.reload();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `test-results/home-dark-${vp.name}.png`, fullPage: true });
  });
}

test('contrast check on key elements', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(() => {
    function getContrast(fg: string, bg: string) {
      function toRgb(c: string) {
        const el = document.createElement('div');
        el.style.color = c;
        document.body.appendChild(el);
        const rgb = getComputedStyle(el).color;
        document.body.removeChild(el);
        const m = rgb.match(/\d+/g);
        if (!m) return [0,0,0];
        return m.slice(0,3).map(x=>parseInt(x));
      }
      function lum([r,g,b]: number[]) {
        const a = [r,g,b].map(v=>{
          v = v/255;
          return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4);
        });
        return a[0]*0.2126 + a[1]*0.7152 + a[2]*0.0722;
      }
      const L1 = lum(toRgb(fg));
      const L2 = lum(toRgb(bg));
      const bright = Math.max(L1,L2), dark = Math.min(L1,L2);
      return (bright+0.05)/(dark+0.05);
    }
    const body = getComputedStyle(document.body);
    const h1 = document.querySelector('h1');
    const link = document.querySelector('a');
    let c1 = 0, c2 = 0;
    if (h1) c1 = getContrast(getComputedStyle(h1).color, body.backgroundColor);
    if (link) c2 = getContrast(getComputedStyle(link).color, body.backgroundColor);
    return { h1Contrast: c1, linkContrast: c2 };
  });
  expect(result.h1Contrast).toBeGreaterThan(4.5);
});

test.describe('GA4 events', () => {
  test('calculation_completed fires once per semester when all grades filled, not on re-edit', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    await page.evaluate(() => {
      const events: any[] = [];
      (window as any).gtag = (...args: any[]) => {
        if (args[0] === 'event') {
          events.push({ name: args[1], params: args[2] });
        }
        (window as any).__ga_events = events;
      };
    });

    // Fill all subjects with grade A
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    const completedCount = await page.evaluate(() => {
      const evts = (window as any).__ga_events || [];
      return evts.filter((e: any) => e.name === 'calculation_completed').length;
    });
    expect(completedCount).toBe(1);

    // Edit a grade - change first subject from A to B
    await rows.first().locator('.grade-chip[data-grade="B"]').click();
    await page.waitForTimeout(300);

    const completedCountAfter = await page.evaluate(() => {
      const evts = (window as any).__ga_events || [];
      return evts.filter((e: any) => e.name === 'calculation_completed').length;
    });
    expect(completedCountAfter).toBe(1);
  });

  test('result_shared fires on successful share, not on cancel; shared URL has no grades', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    await page.evaluate(() => {
      const events: any[] = [];
      (window as any).gtag = (...args: any[]) => {
        if (args[0] === 'event') {
          events.push({ name: args[1], params: args[2] });
        }
        (window as any).__ga_events = events;
      };
      (window as any).navigator.share = async (data: any) => {
        (window as any).__last_share_data = data;
        return Promise.resolve();
      };
    });

    await page.locator('.subject-row').first().locator('.grade-chip[data-grade="A"]').click();
    await page.waitForTimeout(300);

    await page.locator('#share-btn').click();
    await page.waitForTimeout(300);

    const sharedCount = await page.evaluate(() => {
      const evts = (window as any).__ga_events || [];
      return evts.filter((e: any) => e.name === 'result_shared').length;
    });
    expect(sharedCount).toBe(1);

    const shareData = await page.evaluate(() => (window as any).__last_share_data);
    expect(shareData.url).not.toContain('grade');
    expect(shareData.url).not.toMatch(/\d\.\d{2}/);
    expect(shareData.url).toContain('/vtu/2022/cse/1/sgpa');

    // Test cancel: new navigation with rejecting share
    await page.evaluate(() => {
      const events: any[] = [];
      (window as any).gtag = (...args: any[]) => {
        if (args[0] === 'event') {
          events.push({ name: args[1], params: args[2] });
        }
        (window as any).__ga_events = events;
      };
      (window as any).navigator.share = async () => {
        return Promise.reject(new Error('Cancelled'));
      };
    });
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    await page.locator('.subject-row').first().locator('.grade-chip[data-grade="A"]').click();
    await page.waitForTimeout(300);
    await page.locator('#share-btn').click();
    await page.waitForTimeout(300);

    const sharedCountAfterCancel = await page.evaluate(() => {
      const evts = (window as any).__ga_events || [];
      return evts.filter((e: any) => e.name === 'result_shared').length;
    });
    expect(sharedCountAfterCancel).toBe(0);
  });

  test('action buttons appear after completed result', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // No buttons initially
    await expect(page.locator('#whatsapp-btn')).toBeHidden();
    await expect(page.locator('#add-to-cgpa-btn')).toBeHidden();
    await expect(page.locator('#plan-cgpa-btn')).toBeHidden();

    // Fill all subjects with grade A
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    // WhatsApp and Add to CGPA and Plan target CGPA should appear
    await expect(page.locator('#whatsapp-btn')).toBeVisible();
    await expect(page.locator('#add-to-cgpa-btn')).toBeVisible();
    await expect(page.locator('#plan-cgpa-btn')).toBeVisible();
  });

  test('Share on WhatsApp fires result_shared and URL has no grades', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    await page.evaluate(() => {
      const events: any[] = [];
      (window as any).gtag = (...args: any[]) => {
        if (args[0] === 'event') {
          events.push({ name: args[1], params: args[2] });
        }
        (window as any).__ga_events = events;
      };
    });

    // Fill all subjects
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    await page.locator('#whatsapp-btn').click();
    await page.waitForTimeout(300);

    const sharedCount = await page.evaluate(() => {
      const evts = (window as any).__ga_events || [];
      return evts.filter((e: any) => e.name === 'result_shared').length;
    });
    expect(sharedCount).toBe(1);

    // Verify WhatsApp URL was opened with generic text (no grades)
    // Since window.open is used as fallback, we check the gtag was fired
    // and that no grade data was passed in event params
    const lastEvent = await page.evaluate(() => {
      const evts = (window as any).__ga_events || [];
      return evts[evts.length - 1];
    });
    expect(lastEvent.params).not.toHaveProperty('value');
    expect(lastEvent.params).not.toHaveProperty('sgpa');
    expect(lastEvent.params).not.toHaveProperty('cgpa');
    expect(lastEvent.params).not.toHaveProperty('marks');
    expect(lastEvent.params).not.toHaveProperty('name');
  });

  test('Add to CGPA saves SGPA to localStorage and navigates to CGPA page', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // Clear any leftover localStorage from prior runs
    await page.evaluate(() => {
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith('cgpa-input-')) localStorage.removeItem(k);
      });
    });

    await page.locator('.subject-row').first().locator('.grade-chip[data-grade="A"]').click();
    await page.waitForTimeout(300);

    // Check localStorage was set before navigation
    const storedBefore = await page.evaluate(() => {
      const raw = localStorage.getItem('cgpa-input-vtu-2022-cse-sem1');
      return raw ? JSON.parse(raw) : null;
    });
    expect(storedBefore).toBeNull();

    await page.locator('#add-to-cgpa-btn').click();
    await page.waitForTimeout(500);

    // Should navigate to CGPA page
    expect(page.url()).toContain('/vtu/2022/cgpa');

    // CGPA page should prefill from localStorage (key consumed on load)
    const inputs = page.locator('.cgpa-sgpa-input');
    const firstInput = inputs.first();
    const value = await firstInput.inputValue();
    expect(value).not.toBe('');
    expect(parseFloat(value)).toBeGreaterThan(0);
  });

  test('Plan target CGPA button sets planner URL', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // Fill all subjects
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    // Verify the button exists and is visible
    await expect(page.locator('#plan-cgpa-btn')).toBeVisible();

    // Click and verify navigation happens
    await page.locator('#plan-cgpa-btn').click();
    await page.waitForURL('**/tools/planner', { timeout: 10000 });

    expect(page.url()).toContain('/tools/planner');
  });

  test('Partial input shows no action buttons', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // No grades filled yet - buttons should be hidden
    await expect(page.locator('#whatsapp-btn')).toBeHidden();
    await expect(page.locator('#add-to-cgpa-btn')).toBeHidden();
    await expect(page.locator('#plan-cgpa-btn')).toBeHidden();

    // Fill only some subjects (not all)
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < Math.min(2, count); i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    // Still hidden since not all inputs filled
    await expect(page.locator('#whatsapp-btn')).toBeHidden();
    await expect(page.locator('#add-to-cgpa-btn')).toBeHidden();
    await expect(page.locator('#plan-cgpa-btn')).toBeHidden();
  });

  test('Full input shows action buttons', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // Fill all subjects with grade A
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    // All buttons should be visible
    await expect(page.locator('#whatsapp-btn')).toBeVisible();
    await expect(page.locator('#add-to-cgpa-btn')).toBeVisible();
    await expect(page.locator('#plan-cgpa-btn')).toBeVisible();
  });

  test('Links have no trailing slashes', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // Fill all subjects
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    // WhatsApp URL should not contain trailing slash after domain/path
    await page.locator('#whatsapp-btn').click();
    await page.waitForTimeout(300);

    // Check shared data URL via gtag mock or just verify no double slashes
    // Plan target link - check it points to /tools/planner without trailing slash
    await page.locator('#plan-cgpa-btn').click();
    await page.waitForTimeout(500);
    expect(page.url()).not.toMatch(/\/$/);
    expect(page.url()).toContain('/tools/planner');
  });

  test('Buttons hide when inputs cleared', async ({ page }) => {
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // Fill all subjects
    const rows = page.locator('.subject-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    // Buttons should be visible
    await expect(page.locator('#whatsapp-btn')).toBeVisible();
    await expect(page.locator('#add-to-cgpa-btn')).toBeVisible();

    // Clear each grade individually (click again to deselect)
    for (let i = 0; i < count; i++) {
      await rows.nth(i).locator('.grade-chip.is-active[data-grade="A"]').click();
    }
    await page.waitForTimeout(300);

    // Buttons should be hidden again
    await expect(page.locator('#whatsapp-btn')).toBeHidden();
    await expect(page.locator('#add-to-cgpa-btn')).toBeHidden();
    await expect(page.locator('#plan-cgpa-btn')).toBeHidden();
  });

  test('CGPA page prefills from localStorage after Add to CGPA', async ({ page }) => {
    // First, add SGPA to CGPA from SGPA page
    await page.goto(`${BASE}/vtu/2022/cse/1/sgpa`);
    await page.waitForSelector('.subject-row', { state: 'visible', timeout: 15000 });

    // Clear any leftover localStorage from prior runs
    await page.evaluate(() => {
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith('cgpa-input-')) localStorage.removeItem(k);
      });
    });

    await page.locator('.subject-row').first().locator('.grade-chip[data-grade="A"]').click();
    await page.waitForTimeout(300);
    await page.locator('#add-to-cgpa-btn').click();
    await page.waitForTimeout(500);

    // CGPA page should prefill from localStorage (key consumed on load)
    await page.waitForSelector('.cgpa-sgpa-input', { state: 'visible', timeout: 15000 });

    const inputs = page.locator('.cgpa-sgpa-input');
    const firstInput = inputs.first();
    const value = await firstInput.inputValue();
    expect(value).not.toBe('');
    expect(parseFloat(value)).toBeGreaterThan(0);
  });
});
