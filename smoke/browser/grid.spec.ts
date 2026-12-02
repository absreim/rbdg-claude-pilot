import { expect, test } from '@playwright/test';

// Each consumer app renders the same six planets, sortable and selectable.
test('the packed grid renders, is styled, sorts and selects', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');

  const grid = page.getByRole('grid', { name: 'Planets' });
  await expect(grid).toBeVisible();
  const bodyRows = grid.getByRole('rowgroup').nth(1).getByRole('row');
  await expect(bodyRows).toHaveCount(6);

  // Both stylesheets reached the page: the grid's layout and tokens,
  // and Bootstrap's (the tokens resolve to Bootstrap's --bs-* values).
  const styles = await grid.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      display: cs.display,
      bg: cs.getPropertyValue('--bsdg-bg').trim(),
      bodyBg: getComputedStyle(document.documentElement).getPropertyValue('--bs-body-bg').trim(),
      checkboxAppearance: getComputedStyle(el.querySelector('.form-check-input')!).appearance,
    };
  });
  expect(styles.display).toBe('flex');
  expect(styles.bg).not.toBe('');
  expect(styles.bodyBg).not.toBe('');
  expect(styles.checkboxAppearance).toBe('none');

  // Sorting works after hydration.
  const moons = grid.getByRole('columnheader', { name: /Moons/ });
  await moons.click();
  await expect(moons).toHaveAttribute('aria-sort', 'ascending');
  await moons.click();
  await expect(moons).toHaveAttribute('aria-sort', 'descending');
  await expect(bodyRows.first()).toContainText('Saturn');

  // Selection works.
  const earth = bodyRows.filter({ hasText: 'Earth' });
  await earth.getByRole('checkbox').check();
  await expect(earth).toHaveAttribute('aria-selected', 'true');

  expect(errors, 'console errors').toEqual([]);
});
