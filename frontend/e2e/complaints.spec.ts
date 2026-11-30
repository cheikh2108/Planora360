import { expect, test } from '@playwright/test';
import { attachHealth, monitor } from './support/monitor';
import { storageStatePath } from './support/users';

/** Module plaintes : saisie par l'équipe, traitement, formulaire public et suivi. */
test.describe('Plaintes (coordinateur)', () => {
  test.use({ storageState: storageStatePath('coordinateur') });

  test('enregistrer une plainte puis la résoudre avec une réponse au plaignant', async ({ page }, testInfo) => {
    const health = monitor(page);
    const subject = `Forage en panne ${Date.now().toString().slice(-6)}`;

    await page.goto('/plaintes');
    await page.getByRole('button', { name: /Enregistrer une plainte/ }).click();
    await expect(page).toHaveURL(/\/plaintes\/nouvelle$/);

    await page.getByText('Réclamation', { exact: true }).click();
    await page.getByLabel('Catégorie *').selectOption('QUALITE_SERVICES');
    await page.getByLabel('Gravité').selectOption('ELEVEE');
    await page.getByLabel('Objet *').fill(subject);
    await page.getByLabel('Description *').fill('Le forage du village ne fonctionne plus depuis deux semaines.');
    await page.getByLabel('Nom').fill('Fatou Sarr');
    await page.getByLabel('Localité', { exact: false }).fill('Kolda');
    await page.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(page).toHaveURL(/\/plaintes\/[a-z0-9]+$/);
    await expect(page.getByRole('heading', { name: subject })).toBeVisible();
    await expect(page.getByText('Reçue', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/7 jours pour répondre/)).toBeVisible();
    const reference = (await page.getByRole('heading', { level: 1 }).first().textContent())?.match(/PL-[A-Z0-9]{8}/)?.[0];
    expect(reference).toBeTruthy();

    // Une note interne, puis la résolution
    await page.getByLabel('Ajouter une note interne').fill('Technicien envoyé sur place');
    await page.getByRole('button', { name: 'Ajouter' }).click();
    await expect(page.getByText('Technicien envoyé sur place')).toBeVisible();

    await page.getByRole('button', { name: 'Résoudre' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Confirmer' })).toBeDisabled();
    await dialog.getByLabel(/Réponse apportée au plaignant/).fill('La pompe a été remplacée le 28 novembre.');
    await dialog.getByRole('button', { name: 'Confirmer' }).click();
    await expect(page.getByText('Réponse communiquée au plaignant')).toBeVisible();
    await expect(page.getByText('Résolue', { exact: true }).first()).toBeVisible();

    // Dans la liste « Toutes »
    await page.goto('/plaintes');
    await page.getByRole('tab', { name: 'Toutes' }).click();
    await page.getByPlaceholder(/N° de suivi/).fill(reference!);
    await expect(page.getByRole('link', { name: new RegExp(subject) })).toBeVisible();

    await attachHealth(testInfo, health);
    expect(health.pageErrors).toEqual([]);
    expect(health.serverErrors).toEqual([]);
  });

  test('formulaire public : activation, dépôt sans compte, numéro de suivi', async ({ page, browser }, testInfo) => {
    const health = monitor(page);
    await page.goto('/plaintes');
    const toggle = page.getByRole('switch', { name: 'Activer le formulaire public' });
    if (!(await toggle.isChecked())) await toggle.click({ force: true });
    await expect(toggle).toBeChecked();
    await expect(page.getByAltText('QR code du formulaire de plainte')).toBeVisible();
    const link = await page.locator('span.font-mono').filter({ hasText: '/deposer-une-plainte/' }).textContent();
    expect(link).toMatch(/\/deposer-une-plainte\/[a-z0-9]+$/);

    // Visiteur sans compte
    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const pub = await visitor.newPage();
    await pub.goto(new URL(link!).pathname);
    await expect(pub.getByRole('heading', { name: 'Déposer une plainte ou un avis' })).toBeVisible();
    await pub.getByText('Suggestion', { exact: true }).click();
    await pub.getByLabel('Sujet *').selectOption('AUTRE');
    await pub.getByLabel('En quelques mots *').fill('Séances le samedi');
    await pub.getByLabel('Expliquez la situation *').fill('Beaucoup de participants travaillent en semaine.');
    await pub.getByText('Je souhaite rester anonyme').click();
    await pub.getByRole('button', { name: 'Envoyer' }).click();

    await expect(pub.getByRole('heading', { name: /votre message est bien reçu/ })).toBeVisible();
    const reference = (await pub.locator('span.font-mono').first().textContent())?.trim();
    expect(reference).toMatch(/^PL-[A-Z0-9]{8}$/);
    await pub.getByRole('link', { name: 'Suivre ma plainte' }).click();
    await expect(pub).toHaveURL(/\/suivi-plainte\?ref=PL-/);
    await expect(pub.getByText(reference!)).toBeVisible();
    await expect(pub.getByText(/Statut actuel : Reçue/)).toBeVisible();
    await visitor.close();

    // L'équipe la retrouve
    await page.goto('/plaintes');
    await page.getByPlaceholder(/N° de suivi/).fill(reference!);
    await expect(page.getByRole('link', { name: /Séances le samedi/ })).toBeVisible();

    await attachHealth(testInfo, health);
    expect(health.pageErrors).toEqual([]);
  });
});

test.describe('Plaintes (observateur)', () => {
  test.use({ storageState: storageStatePath('observateur') });

  test('consultation seule : pas de bouton d’enregistrement ni d’activation du formulaire', async ({ page }, testInfo) => {
    const health = monitor(page);
    await page.goto('/plaintes');
    await expect(page.getByRole('heading', { name: 'Plaintes et feedbacks' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Enregistrer une plainte/ })).toHaveCount(0);
    await expect(page.getByRole('switch', { name: 'Activer le formulaire public' })).toHaveCount(0);
    await attachHealth(testInfo, health);
    expect(health.pageErrors).toEqual([]);
  });
});
