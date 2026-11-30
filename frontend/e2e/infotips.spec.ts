import { expect, test } from '@playwright/test';
import { attachHealth, monitor } from './support/monitor';
import { storageStatePath } from './support/users';

/** Petits « i » : explication au clic/toucher, au clavier, fermeture propre. */
test.describe('Infobulles « i »', () => {
  test.use({ storageState: storageStatePath('coordinateur') });

  test('le « i » du module et d’un indicateur s’ouvrent et se ferment', async ({ page }, testInfo) => {
    const health = monitor(page);
    await page.goto('/plaintes');

    // « i » à côté du titre du module
    const moduleTip = page.getByRole('button', { name: 'Explication : Plaintes et feedbacks' });
    await moduleTip.click();
    const bubble = page.getByRole('tooltip');
    await expect(bubble).toBeVisible();
    await expect(bubble).toContainText('mécanisme de gestion des plaintes');
    await expect(moduleTip).toHaveAttribute('aria-expanded', 'true');

    // Toucher ailleurs ferme la bulle
    await page.mouse.click(5, 300);
    await expect(bubble).toHaveCount(0);

    // Au clavier : Entrée ouvre, Échap ferme et rend le focus
    const kpiTip = page.getByRole('button', { name: 'Explication : Réponses dans les délais' });
    await kpiTip.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('tooltip')).toContainText('avant leur date limite');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(kpiTip).toBeFocused();

    // La bulle reste dans l'écran
    await kpiTip.click();
    const box = await page.getByRole('tooltip').boundingBox();
    const vp = page.viewportSize()!;
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);

    await attachHealth(testInfo, health);
    expect(health.pageErrors).toEqual([]);
  });

  test('dans un formulaire, le « i » ne coche ni n’active le champ', async ({ page }) => {
    await page.goto('/plaintes/nouvelle');
    await page.getByRole('button', { name: 'Explication : Canal de réception' }).click();
    await expect(page.getByRole('tooltip')).toContainText('Comment la plainte est arrivée');
    await expect(page.locator('#channel')).not.toBeFocused();
  });
});
