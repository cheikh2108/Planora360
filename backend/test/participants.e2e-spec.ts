import * as Excel from 'exceljs';
import { ApiClient } from './helpers/api-client';
import { closeTestApp, createTestApp, TestContext } from './helpers/app';
import { createPlanWithActivity, createTenant, login, Tenant } from './helpers/fixtures';

/** Participants : identité, fonction, structure et lieu de provenance (plus de mode de paiement ni de montant). */
describe('Participants', () => {
  let ctx: TestContext;
  let tenant: Tenant;
  let coord: ApiClient;

  const xlsx = async (rows: Array<Array<string | number | null>>) => {
    const wb = new Excel.Workbook();
    const ws = wb.addWorksheet('Participants');
    rows.forEach((r) => ws.addRow(r));
    return Buffer.from(await wb.xlsx.writeBuffer());
  };
  const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

  beforeAll(async () => {
    ctx = await createTestApp();
    tenant = await createTenant(ctx.prisma, 'participants');
    coord = await login(ctx.http, tenant.users.coordinateur);
  });
  afterAll(() => closeTestApp(ctx));

  it('enregistre fonction, structure et provenance ; le téléphone est facultatif', async () => {
    const { activity } = await createPlanWithActivity(coord, 'Atelier participants');
    const res = await coord.post('/api/participants', {
      activityId: activity.id,
      firstName: '  Awa ',
      lastName: 'Diop',
      jobTitle: 'Chargée de suivi',
      structure: 'Mairie de Kolda',
      origin: 'Kolda',
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      firstName: 'Awa',
      jobTitle: 'Chargée de suivi',
      structure: 'Mairie de Kolda',
      origin: 'Kolda',
      phone: null,
    });
    const list = await coord.get(`/api/participants/activity/${activity.id}`);
    expect(list.body).toHaveLength(1);
  });

  it('refuse les anciens champs de paiement et un doublon de téléphone sur la même activité', async () => {
    const { activity } = await createPlanWithActivity(coord, 'Atelier doublons');
    const base = { activityId: activity.id, firstName: 'Moussa', lastName: 'Fall', phone: '+221770001122' };
    expect((await coord.post('/api/participants', { ...base, paymentMode: 'WAVE', amount: 5000 })).status).toBe(400);
    expect((await coord.post('/api/participants', base)).status).toBe(201);
    const dup = await coord.post('/api/participants', { ...base, firstName: 'Autre' });
    expect(dup.status).toBe(409);
  });

  it('importe un fichier Excel (en-têtes souples, colonnes facultatives, lignes vides ignorées)', async () => {
    const { activity } = await createPlanWithActivity(coord, 'Atelier import');
    const file = await xlsx([
      ['prénom', 'NOM', 'Fonction', 'Structure', 'Provenance', 'Téléphone'],
      ['Fatou', 'Sarr', 'Infirmière', 'Poste de santé de Médina', 'Ziguinchor', 771234567],
      ['Ousmane', 'Ba', null, 'ONG Jeunesse', 'Sédhiou', null],
      [null, null, null, null, null, null],
      ['Aïda', 'Ndiaye', 'Enseignante', null, null, null],
    ]);
    const res = await coord.upload('/api/participants/import', 'file', file, 'participants.xlsx', XLSX_TYPE, {
      activityId: activity.id,
    });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ success: true, imported: 3, total: 3, errors: [] });

    const list = (await coord.get(`/api/participants/activity/${activity.id}`)).body;
    const fatou = list.find((p: any) => p.firstName === 'Fatou');
    expect(fatou).toMatchObject({ jobTitle: 'Infirmière', structure: 'Poste de santé de Médina', origin: 'Ziguinchor', phone: '771234567' });
    expect(fatou.paymentMode).toBeNull();
    expect(list.find((p: any) => p.firstName === 'Ousmane')).toMatchObject({ jobTitle: null, origin: 'Sédhiou' });
  });

  it('signale les lignes sans prénom ou nom, sans rien importer', async () => {
    const { activity } = await createPlanWithActivity(coord, 'Atelier import erreurs');
    const file = await xlsx([
      ['Prénom', 'Nom', 'Structure'],
      ['Mariama', 'Kane', 'GIE'],
      ['', 'SansPrenom', 'GIE'],
    ]);
    const res = await coord.upload('/api/participants/import', 'file', file, 'p.xlsx', XLSX_TYPE, { activityId: activity.id });
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toEqual([{ line: 3, error: 'Prénom et Nom sont obligatoires' }]);
    expect((await coord.get(`/api/participants/activity/${activity.id}`)).body).toHaveLength(0);
  });

  it('refuse un import vers l’activité d’une autre organisation', async () => {
    const other = await createTenant(ctx.prisma, 'participants-autre');
    const otherCoord = await login(ctx.http, other.users.coordinateur);
    const { activity } = await createPlanWithActivity(otherCoord, 'Activité étrangère');
    const file = await xlsx([['Prénom', 'Nom'], ['A', 'B']]);
    const res = await coord.upload('/api/participants/import', 'file', file, 'p.xlsx', XLSX_TYPE, { activityId: activity.id });
    expect(res.status).toBe(404);
  });
});
