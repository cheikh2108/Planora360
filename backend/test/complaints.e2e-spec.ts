import request from 'supertest';
import { NotificationsService } from '../src/notifications/notifications.service';
import { ApiClient } from './helpers/api-client';
import { closeTestApp, createTestApp, TestContext } from './helpers/app';
import { createPlanWithActivity, createTenant, createUser, login, Tenant, TestUser } from './helpers/fixtures';

/** Module de gestion des plaintes : saisie, confidentialité, traitement, statistiques, formulaire public. */
describe('Gestion des plaintes', () => {
  let ctx: TestContext;
  let t: Tenant;
  let rp: TestUser;
  let admin: ApiClient;
  let coord: ApiClient;
  let projet: ApiClient;
  let obs: ApiClient;
  let valid: ApiClient;
  let mail: jest.SpyInstance;
  let received: jest.SpyInstance;
  let assigned: jest.SpyInstance;

  const base = {
    type: 'PLAINTE',
    category: 'QUALITE_SERVICES',
    channel: 'TELEPHONE',
    subject: 'Forage en panne depuis deux semaines',
    description: 'Le forage du village ne fonctionne plus depuis deux semaines, les femmes marchent 5 km.',
    complainantName: 'Fatou Sarr',
    complainantPhone: '771112233',
    complainantLocality: 'Kolda',
  };

  beforeAll(async () => {
    ctx = await createTestApp();
    t = await createTenant(ctx.prisma, 'plaintes');
    rp = await createUser(ctx.prisma, t.org.id, 'Responsable de projet', 'plaintes-rp');
    [admin, coord, projet, obs, valid] = await Promise.all([
      login(ctx.http, t.users.admin),
      login(ctx.http, t.users.coordinateur),
      login(ctx.http, rp),
      login(ctx.http, t.users.observateur),
      login(ctx.http, t.users.validateur),
    ]);
    const notif = ctx.app.get(NotificationsService);
    mail = jest.spyOn(notif as any, 'sendEmail').mockResolvedValue(undefined);
    received = jest.spyOn(notif, 'sendComplaintReceived');
    assigned = jest.spyOn(notif, 'sendComplaintAssigned');
  });
  afterAll(async () => {
    [mail, received, assigned].forEach((s) => s.mockRestore());
    await closeTestApp(ctx);
  });
  beforeEach(() => [received, assigned].forEach((s) => s.mockClear()));

  it('enregistre une plainte : numéro de suivi, délai selon la gravité, historique, administrateurs prévenus', async () => {
    const { plan, activity } = await createPlanWithActivity(projet, 'Plan forages');
    const res = await projet.post('/api/complaints', { ...base, actionPlanId: plan.id, activityId: activity.id });
    expect(res.status).toBe(201);
    expect(res.body.reference).toMatch(/^PL-[23456789A-HJKMNP-Z]{8}$/);
    expect(res.body).toMatchObject({ status: 'RECUE', severity: 'MOYENNE', sensitive: false, complainantName: 'Fatou Sarr' });
    expect(res.body.activity.title).toBe(activity.title);
    const days = (new Date(res.body.dueDate).getTime() - new Date(res.body.receivedAt).getTime()) / 86_400_000;
    expect(Math.round(days)).toBe(15);
    expect(res.body.events.map((e: any) => e.type)).toEqual(['CREATED']);
    const recipients = received.mock.calls.map((c) => c[0].email).sort();
    expect(recipients).toEqual([t.users.admin.email, t.users.coordinateur.email].sort());
  });

  it('plainte anonyme : identité non conservée, localité gardée ; gravité critique = 3 jours', async () => {
    const res = await coord.post('/api/complaints', { ...base, isAnonymous: true, severity: 'CRITIQUE' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ isAnonymous: true, complainantName: null, complainantPhone: null, complainantLocality: 'Kolda' });
    expect(Math.round((new Date(res.body.dueDate).getTime() - Date.now()) / 86_400_000)).toBe(3);
  });

  it('seuls les rôles de terrain enregistrent ; données invalides refusées', async () => {
    expect((await obs.post('/api/complaints', base)).status).toBe(403);
    expect((await valid.post('/api/complaints', base)).status).toBe(403);
    expect((await coord.post('/api/complaints', { ...base, category: 'INCONNUE' })).status).toBe(400);
    expect((await coord.post('/api/complaints', { ...base, description: 'court' })).status).toBe(400);
    const future = new Date(Date.now() + 3 * 86_400_000).toISOString();
    expect((await coord.post('/api/complaints', { ...base, receivedAt: future })).status).toBe(400);
  });

  it('plainte sensible : réservée aux administrateurs, coordinateurs et à la personne assignée, jamais dans le journal', async () => {
    const res = await coord.post('/api/complaints', {
      ...base,
      category: 'VBG_EAS_HS',
      subject: 'Signalement confidentiel',
      description: 'Description confidentielle d’un cas signalé par une bénéficiaire.',
    });
    expect(res.status).toBe(201);
    expect(res.body.sensitive).toBe(true);
    expect(Math.round((new Date(res.body.dueDate).getTime() - Date.now()) / 86_400_000)).toBe(7);
    const id = res.body.id;

    expect((await admin.get(`/api/complaints/${id}`)).status).toBe(200);
    expect((await projet.get(`/api/complaints/${id}`)).status).toBe(404);
    expect((await obs.get(`/api/complaints/${id}`)).status).toBe(404);
    const obsList = await obs.get('/api/complaints?limit=100');
    expect(obsList.body.data.some((c: any) => c.id === id)).toBe(false);
    // Le courriel de notification ne contient pas l'objet
    expect(received.mock.calls.every((c) => c[0].subject === null && c[0].sensitive)).toBe(true);
    expect(await ctx.prisma.auditLog.count({ where: { entityId: id } })).toBe(0);

    // Assignée au validateur : il y accède et peut la traiter
    expect((await coord.post(`/api/complaints/${id}/assign`, { assignedToId: t.users.validateur.id })).status).toBe(200);
    expect(assigned.mock.calls[0][0]).toMatchObject({ email: t.users.validateur.email, subject: null });
    expect((await valid.get(`/api/complaints/${id}`)).status).toBe(200);
    expect((await valid.post(`/api/complaints/${id}/comments`, { message: 'Contact pris avec la plaignante' })).status).toBe(200);
  });

  it('traitement : assignation, transitions contrôlées, réponse obligatoire, clôture et réouverture', async () => {
    const created = (await projet.post('/api/complaints', base)).body;
    const id = created.id;

    // Le validateur n'est ni gestionnaire ni assigné
    expect((await valid.post(`/api/complaints/${id}/status`, { status: 'EN_TRAITEMENT' })).status).toBe(403);
    expect((await valid.post(`/api/complaints/${id}/assign`, { assignedToId: t.users.validateur.id })).status).toBe(403);

    const a = await projet.post(`/api/complaints/${id}/assign`, { assignedToId: t.users.validateur.id });
    expect(a.body).toMatchObject({ status: 'EN_TRAITEMENT', assignedTo: { id: t.users.validateur.id } });

    expect((await valid.post(`/api/complaints/${id}/status`, { status: 'CLOTUREE' })).status).toBe(400);
    const noAnswer = await valid.post(`/api/complaints/${id}/status`, { status: 'RESOLUE' });
    expect(noAnswer.status).toBe(400);
    expect(noAnswer.body.message).toMatch(/réponse/);

    const resolved = await valid.post(`/api/complaints/${id}/status`, {
      status: 'RESOLUE',
      resolution: 'Le forage a été réparé le 28 novembre ; la pompe a été remplacée.',
      message: 'Facture jointe au dossier',
    });
    expect(resolved.status).toBe(200);
    expect(resolved.body.resolvedAt).not.toBeNull();
    expect(resolved.body.resolution).toMatch(/réparé/);

    expect((await valid.post(`/api/complaints/${id}/status`, { status: 'CLOTUREE' })).body.status).toBe('CLOTUREE');
    // Réouverture d'une plainte clôturée : gestionnaires seulement
    expect((await valid.post(`/api/complaints/${id}/status`, { status: 'EN_TRAITEMENT' })).status).toBe(403);
    const reopened = await coord.post(`/api/complaints/${id}/status`, { status: 'EN_TRAITEMENT', message: 'Le forage est de nouveau en panne' });
    expect(reopened.body).toMatchObject({ status: 'EN_TRAITEMENT', resolvedAt: null, closedAt: null });
    expect(reopened.body.events.map((e: any) => e.type)).toEqual(['CREATED', 'ASSIGNED', 'STATUS_CHANGED', 'STATUS_CHANGED', 'STATUS_CHANGED']);
    expect(await ctx.prisma.auditLog.count({ where: { entityId: id, action: 'COMPLAINT_STATUS_CHANGED' } })).toBe(3);
  });

  it('modification réservée aux gestionnaires ; une catégorie sensible rend la plainte sensible', async () => {
    const created = (await coord.post('/api/complaints', base)).body;
    expect((await obs.patch(`/api/complaints/${created.id}`, { severity: 'ELEVEE' })).status).toBe(403);
    const upd = await coord.patch(`/api/complaints/${created.id}`, { category: 'FRAUDE_CORRUPTION', sensitive: false });
    expect(upd.body.sensitive).toBe(true);
    // Le responsable de projet n'y a plus accès
    expect((await projet.get(`/api/complaints/${created.id}`)).status).toBe(404);
  });

  it('suppression par l’administrateur seulement', async () => {
    const created = (await coord.post('/api/complaints', base)).body;
    expect((await coord.delete(`/api/complaints/${created.id}`)).status).toBe(403);
    expect((await admin.delete(`/api/complaints/${created.id}`)).status).toBe(204);
    expect((await admin.get(`/api/complaints/${created.id}`)).status).toBe(404);
  });

  it('liste filtrable et statistiques', async () => {
    await coord.post('/api/complaints', { ...base, type: 'SUGGESTION', category: 'AUTRE', subject: 'Ajouter des séances le samedi' });
    const sugg = await obs.get('/api/complaints?type=SUGGESTION');
    expect(sugg.body.data.length).toBeGreaterThanOrEqual(1);
    expect(sugg.body.data.every((c: any) => c.type === 'SUGGESTION')).toBe(true);
    const search = await obs.get('/api/complaints?search=samedi');
    expect(search.body.data.map((c: any) => c.subject)).toContain('Ajouter des séances le samedi');
    expect((await obs.get('/api/complaints?status=INCONNU')).status).toBe(400);

    // Une plainte en retard
    const late = (await coord.post('/api/complaints', base)).body;
    await ctx.prisma.complaint.update({ where: { id: late.id }, data: { dueDate: new Date(Date.now() - 86_400_000) } });
    expect((await coord.get('/api/complaints?overdue=true')).body.data.map((c: any) => c.id)).toContain(late.id);

    const done = (await coord.post('/api/complaints', base)).body;
    await coord.post(`/api/complaints/${done.id}/status`, { status: 'RESOLUE', resolution: 'Réparation effectuée.' });

    const stats = (await admin.get('/api/complaints/stats')).body;
    expect(stats.total).toBeGreaterThanOrEqual(5);
    expect(stats.overdue).toBeGreaterThanOrEqual(1);
    expect(stats.byType.SUGGESTION).toBeGreaterThanOrEqual(1);
    expect(stats.byCategory.VBG_EAS_HS).toBeGreaterThanOrEqual(1);
    expect(stats.avgResolutionDays).not.toBeNull();
    // L'observateur ne compte pas les plaintes sensibles
    const obsStats = (await obs.get('/api/complaints/stats')).body;
    expect(obsStats.byCategory.VBG_EAS_HS).toBeUndefined();
  });

  it('isolement entre organisations', async () => {
    const created = (await coord.post('/api/complaints', base)).body;
    const other = await createTenant(ctx.prisma, 'plaintes-autre');
    const otherAdmin = await login(ctx.http, other.users.admin);
    expect((await otherAdmin.get(`/api/complaints/${created.id}`)).status).toBe(404);
    expect((await otherAdmin.get('/api/complaints')).body.data.some((c: any) => c.id === created.id)).toBe(false);
  });

  describe('formulaire public', () => {
    const publicBody = {
      type: 'RECLAMATION',
      category: 'CIBLAGE_BENEFICIAIRES',
      subject: 'Mon nom n’est pas sur la liste',
      description: 'J’ai participé au recensement mais je ne figure pas sur la liste des bénéficiaires.',
      complainantName: 'Moussa Ba',
      complainantPhone: '779998877',
    };

    it('désactivé par défaut ; activation par l’administrateur ou le coordinateur', async () => {
      expect((await request(ctx.http).get(`/api/public/complaints/${t.org.id}`)).status).toBe(404);
      expect((await request(ctx.http).post(`/api/public/complaints/${t.org.id}`).send(publicBody)).status).toBe(404);
      expect((await obs.patch('/api/complaints/public-form', { enabled: true })).status).toBe(403);
      const on = await coord.patch('/api/complaints/public-form', { enabled: true });
      expect(on.body).toMatchObject({ enabled: true, organizationId: t.org.id });
    });

    it('dépôt sans compte, numéro de suivi, suivi public sans données internes', async () => {
      const form = await request(ctx.http).get(`/api/public/complaints/${t.org.id}`);
      expect(form.status).toBe(200);
      expect(form.body.organization.name).toBe(t.org.name);
      expect(form.body.categories.VBG_EAS_HS).toMatch(/genre/);

      const sent = await request(ctx.http).post(`/api/public/complaints/${t.org.id}`).send(publicBody);
      expect(sent.status).toBe(201);
      expect(sent.body.reference).toMatch(/^PL-/);
      const saved = await ctx.prisma.complaint.findUniqueOrThrow({ where: { reference: sent.body.reference } });
      expect(saved).toMatchObject({ channel: 'FORMULAIRE_EN_LIGNE', status: 'RECUE', createdById: null, complainantName: 'Moussa Ba' });
      expect(received).toHaveBeenCalled();

      const track = await request(ctx.http).get(`/api/public/complaints/suivi/${sent.body.reference.toLowerCase()}`);
      expect(track.status).toBe(200);
      expect(track.body).toMatchObject({ statusLabel: 'Reçue', response: null, organizationName: t.org.name });
      expect(JSON.stringify(track.body)).not.toMatch(/Moussa|779998877|recensement/);

      // Note interne puis réponse : seule la réponse apparaît au suivi
      await coord.post(`/api/complaints/${saved.id}/comments`, { message: 'Note interne : vérifier la liste du chef de village' });
      await coord.post(`/api/complaints/${saved.id}/status`, { status: 'RESOLUE', resolution: 'Vous avez été ajouté à la liste complémentaire.' });
      const answered = (await request(ctx.http).get(`/api/public/complaints/suivi/${sent.body.reference}`)).body;
      expect(answered).toMatchObject({ statusLabel: 'Résolue', response: 'Vous avez été ajouté à la liste complémentaire.' });
      expect(JSON.stringify(answered)).not.toMatch(/Note interne/);
    });

    it('catégorie sensible déposée en ligne : sensible, gravité élevée', async () => {
      const sent = await request(ctx.http).post(`/api/public/complaints/${t.org.id}`).send({ ...publicBody, category: 'FRAUDE_CORRUPTION', isAnonymous: true });
      const saved = await ctx.prisma.complaint.findUniqueOrThrow({ where: { reference: sent.body.reference } });
      expect(saved).toMatchObject({ sensitive: true, severity: 'ELEVEE', isAnonymous: true, complainantName: null });
    });

    it('champ piège rempli : réponse normale mais rien n’est enregistré ; champs inconnus refusés', async () => {
      const before = await ctx.prisma.complaint.count({ where: { organizationId: t.org.id } });
      const bot = await request(ctx.http).post(`/api/public/complaints/${t.org.id}`).send({ ...publicBody, website: 'http://spam.example' });
      expect(bot.status).toBe(201);
      expect(bot.body.reference).toMatch(/^PL-/);
      expect(await ctx.prisma.complaint.count({ where: { organizationId: t.org.id } })).toBe(before);
      expect((await request(ctx.http).post(`/api/public/complaints/${t.org.id}`).send({ ...publicBody, status: 'RESOLUE' })).status).toBe(400);
      expect((await request(ctx.http).get('/api/public/complaints/suivi/PL-INCONNU1')).status).toBe(404);
    });
  });
});
