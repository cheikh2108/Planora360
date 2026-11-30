import { expect, test } from '@playwright/test';
import { attachHealth, monitor } from './support/monitor';
import { storageStatePath } from './support/users';

/** Participants : fonction, structure et lieu de provenance ; plus de mode de paiement ni de montant. */
test.describe('Participants (coordinateur)', () => {
  test.use({ storageState: storageStatePath('coordinateur') });

  test('ajout d’un participant avec fonction, structure et provenance', async ({ page }, testInfo) => {
    const health = monitor(page);
    const stamp = Date.now().toString().slice(-5);
    await page.goto('/participants/new');

    await expect(page.getByText(/Mode de paiement|Wave|Orange Money|Montant/)).toHaveCount(0);
    await page.locator('#firstName').fill(`Awa${stamp}`);
    await page.locator('#lastName').fill('Diop');
    await page.locator('#jobTitle').fill('Chargée de suivi');
    await page.locator('#structure').fill('Mairie de Kolda');
    await page.locator('#origin').fill('Kolda');
    const formTrigger = page.locator('button.rounded-xl:has(svg.lucide-chevron-down)').first();
    await formTrigger.click();
    const firstOption = page.locator('div.absolute.z-50 div.p-1\\.5 > *').first();
    const activity = (await firstOption.innerText()).trim();
    await firstOption.click();
    await page.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(page).toHaveURL(/\/participants$/);
    const listTrigger = page.locator('button.rounded-xl:has(svg.lucide-chevron-down)').first();
    await expect(listTrigger).not.toContainText('Sélectionnez');
    if (!(await listTrigger.innerText()).includes(activity)) {
      await listTrigger.click();
      await page.locator('div.absolute.z-50').getByText(activity, { exact: true }).click();
    }

    const row = page.getByRole('row', { name: new RegExp(`Awa${stamp} Diop`) });
    await expect(row).toContainText('Chargée de suivi');
    await expect(row).toContainText('Mairie de Kolda');
    await expect(row).toContainText('Kolda');
    for (const header of ['Participant', 'Fonction', 'Structure', 'Lieu de provenance', 'Téléphone']) {
      await expect(page.getByRole('columnheader', { name: header })).toBeVisible();
    }
    await expect(page.getByRole('columnheader', { name: /Mode de paiement|Montant/ })).toHaveCount(0);

    await attachHealth(testInfo, health);
    expect(health.pageErrors).toEqual([]);
  });
});
