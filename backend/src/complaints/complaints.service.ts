import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomInt } from 'crypto';
import { PrismaService } from '../common/prisma/prisma.service';
import { isSuperAdmin, systemRoleName } from '../common/guards/roles.guard';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_CHANNELS,
  COMPLAINT_MANAGERS,
  COMPLAINT_SEVERITIES,
  COMPLAINT_STATUSES,
  COMPLAINT_TYPES,
  ComplaintCategory,
  ComplaintSeverity,
  ComplaintStatus,
  OPEN_STATUSES,
  PUBLIC_FORM_MANAGERS,
  SENSITIVE_READERS,
  STATUSES_REQUIRING_RESPONSE,
  STATUS_TRANSITIONS,
  computeDueDate,
} from './complaint-constants';
import {
  ChangeComplaintStatusDto,
  CreateComplaintDto,
  ListComplaintsQueryDto,
  PublicComplaintDto,
  UpdateComplaintDto,
} from './dto/complaint.dto';

type SessionUser = { id: string; organizationId: string; role?: any; firstName?: string; lastName?: string };

const USER_SUMMARY = { select: { id: true, firstName: true, lastName: true } } as const;
const LIST_SELECT = {
  id: true,
  reference: true,
  type: true,
  category: true,
  channel: true,
  severity: true,
  sensitive: true,
  subject: true,
  status: true,
  isAnonymous: true,
  complainantName: true,
  receivedAt: true,
  dueDate: true,
  resolvedAt: true,
  assignedTo: USER_SUMMARY,
  actionPlan: { select: { id: true, title: true } },
  activity: { select: { id: true, title: true } },
} satisfies Prisma.ComplaintSelect;

/** Alphabet sans caractères ambigus (0/O, 1/I/L) pour un numéro dicté au téléphone. */
const REFERENCE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/**
 * Mécanisme de gestion des plaintes : enregistrement (équipe ou formulaire public), traitement
 * (statuts, assignation, délais, réponse au plaignant), historique et statistiques.
 * Les plaintes sensibles ne sont visibles que des administrateurs, coordinateurs et de la personne assignée.
 */
@Injectable()
export class ComplaintsService {
  private readonly logger = new Logger(ComplaintsService.name);

  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private notifications: NotificationsService,
  ) {}

  // ─── Droits ────────────────────────────────────────────────────────────────

  private roleIn(user: SessionUser, roles: string[]) {
    if (isSuperAdmin(user)) return true;
    const role = systemRoleName(user);
    return !!role && roles.includes(role);
  }
  canSeeSensitive(user: SessionUser) {
    return this.roleIn(user, SENSITIVE_READERS);
  }
  isManager(user: SessionUser) {
    return this.roleIn(user, COMPLAINT_MANAGERS);
  }

  private visibilityWhere(user: SessionUser): Prisma.ComplaintWhereInput {
    const base: Prisma.ComplaintWhereInput = { organizationId: user.organizationId, deletedAt: null };
    if (this.canSeeSensitive(user)) return base;
    return { ...base, OR: [{ sensitive: false }, { assignedToId: user.id }] };
  }

  private async getVisible(user: SessionUser, id: string) {
    const complaint = await this.prisma.complaint.findFirst({ where: { id, ...this.visibilityWhere(user) } });
    // Même réponse qu'une plainte inexistante : on ne révèle pas l'existence d'une plainte sensible
    if (!complaint) throw new NotFoundException('Plainte introuvable');
    return complaint;
  }

  /** Traiter une plainte : gestionnaires, ou la personne assignée. */
  private assertCanProcess(user: SessionUser, complaint: { assignedToId: string | null }) {
    if (this.isManager(user) || complaint.assignedToId === user.id) return;
    throw new ForbiddenException(
      "Seuls l'administrateur, le coordinateur, le responsable de projet ou la personne assignée peuvent traiter cette plainte.",
    );
  }

  private assertManager(user: SessionUser) {
    if (!this.isManager(user)) {
      throw new ForbiddenException("Action réservée à l'administrateur, au coordinateur ou au responsable de projet.");
    }
  }

  // ─── Outils ────────────────────────────────────────────────────────────────

  private async generateReference(): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      let code = '';
      for (let i = 0; i < 8; i++) code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
      const reference = `PL-${code}`;
      const exists = await this.prisma.complaint.findUnique({ where: { reference }, select: { id: true } });
      if (!exists) return reference;
    }
    throw new Error('Impossible de générer un numéro de suivi unique');
  }

  private async assertLinks(organizationId: string, actionPlanId?: string | null, activityId?: string | null) {
    if (actionPlanId) {
      const plan = await this.prisma.actionPlan.findFirst({ where: { id: actionPlanId, organizationId }, select: { id: true } });
      if (!plan) throw new BadRequestException("Le plan d'action indiqué n'existe pas dans votre organisation");
    }
    if (activityId) {
      const activity = await this.prisma.activity.findFirst({ where: { id: activityId, organizationId }, select: { id: true } });
      if (!activity) throw new BadRequestException("L'activité indiquée n'existe pas dans votre organisation");
    }
  }

  private async assertAssignee(organizationId: string, userId: string) {
    const assignee = await this.prisma.user.findFirst({
      where: { id: userId, organizationId, deletedAt: null, isActive: true },
      select: { id: true, email: true, firstName: true },
    });
    if (!assignee) throw new BadRequestException("La personne choisie n'est pas un membre actif de votre organisation");
    return assignee;
  }

  private complainant(dto: { isAnonymous?: boolean; complainantName?: string; complainantPhone?: string; complainantEmail?: string; complainantLocality?: string }) {
    const anonymous = !!dto.isAnonymous;
    return {
      isAnonymous: anonymous,
      complainantName: anonymous ? null : dto.complainantName ?? null,
      complainantPhone: anonymous ? null : dto.complainantPhone ?? null,
      complainantEmail: anonymous ? null : dto.complainantEmail ?? null,
      // La localité reste utile même pour une plainte anonyme
      complainantLocality: dto.complainantLocality ?? null,
    };
  }

  private isSensitive(category: string, requested?: boolean) {
    return COMPLAINT_CATEGORIES[category as ComplaintCategory]?.sensitive || !!requested;
  }

  /** Journal (et donc notifications in-app) : jamais pour une plainte sensible. */
  private async trace(user: SessionUser, complaint: { id: string; reference: string; subject: string; sensitive: boolean }, action: string, extra: Record<string, unknown> = {}) {
    if (complaint.sensitive) return;
    try {
      await this.audit.log({
        organizationId: user.organizationId,
        userId: user.id,
        action,
        entityType: 'Complaint',
        entityId: complaint.id,
        metadata: { reference: complaint.reference, title: complaint.subject, ...extra },
      });
    } catch (error) {
      this.logger.warn(`Journal non écrit pour ${complaint.reference} : ${error}`);
    }
  }

  // ─── Lecture ───────────────────────────────────────────────────────────────

  async list(user: SessionUser, q: ListComplaintsQueryDto) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: Prisma.ComplaintWhereInput = { AND: [this.visibilityWhere(user)] };
    const and = where.AND as Prisma.ComplaintWhereInput[];
    if (q.status) and.push({ status: q.status });
    if (q.state === 'open') and.push({ status: { in: OPEN_STATUSES } });
    if (q.type) and.push({ type: q.type });
    if (q.category) and.push({ category: q.category });
    if (q.severity) and.push({ severity: q.severity });
    if (q.actionPlanId) and.push({ actionPlanId: q.actionPlanId });
    if (q.mine === 'true') and.push({ assignedToId: user.id });
    if (q.overdue === 'true') and.push({ status: { in: OPEN_STATUSES }, dueDate: { lt: new Date() } });
    if (q.search) {
      and.push({
        OR: [
          { reference: { contains: q.search, mode: 'insensitive' } },
          { subject: { contains: q.search, mode: 'insensitive' } },
          { complainantName: { contains: q.search, mode: 'insensitive' } },
          { complainantLocality: { contains: q.search, mode: 'insensitive' } },
        ],
      });
    }

    const [data, total] = await Promise.all([
      this.prisma.complaint.findMany({
        where,
        select: LIST_SELECT,
        orderBy: { receivedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.complaint.count({ where }),
    ]);
    return { data, total, page, limit };
  }

  async stats(user: SessionUser) {
    const where = this.visibilityWhere(user);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const [byStatus, byType, byCategory, byChannel, overdue, receivedThisMonth, resolved] = await Promise.all([
      this.prisma.complaint.groupBy({ by: ['status'], where, _count: { _all: true } }),
      this.prisma.complaint.groupBy({ by: ['type'], where, _count: { _all: true } }),
      this.prisma.complaint.groupBy({ by: ['category'], where, _count: { _all: true } }),
      this.prisma.complaint.groupBy({ by: ['channel'], where, _count: { _all: true } }),
      this.prisma.complaint.count({ where: { ...where, status: { in: OPEN_STATUSES }, dueDate: { lt: now } } }),
      this.prisma.complaint.count({ where: { ...where, receivedAt: { gte: monthStart } } }),
      this.prisma.complaint.findMany({
        where: { ...where, resolvedAt: { not: null } },
        select: { receivedAt: true, resolvedAt: true, dueDate: true },
      }),
    ]);

    const toMap = (rows: Array<{ _count: { _all: number } } & Record<string, any>>, key: string) =>
      Object.fromEntries(rows.map((r) => [r[key], r._count._all]));
    const statusCounts = toMap(byStatus, 'status');
    const total = Object.values(statusCounts).reduce((a: number, b) => a + (b as number), 0);
    const open = OPEN_STATUSES.reduce((sum, s) => sum + (statusCounts[s] ?? 0), 0);
    const day = 24 * 3600 * 1000;
    const avgResolutionDays = resolved.length
      ? Math.round((resolved.reduce((sum, r) => sum + (r.resolvedAt!.getTime() - r.receivedAt.getTime()), 0) / resolved.length / day) * 10) / 10
      : null;
    const resolvedOnTime = resolved.filter((r) => r.resolvedAt! <= r.dueDate).length;

    return {
      total,
      open,
      overdue,
      receivedThisMonth,
      avgResolutionDays,
      resolvedOnTimeRate: resolved.length ? Math.round((resolvedOnTime / resolved.length) * 100) : null,
      byStatus: statusCounts,
      byType: toMap(byType, 'type'),
      byCategory: toMap(byCategory, 'category'),
      byChannel: toMap(byChannel, 'channel'),
    };
  }

  async findOne(user: SessionUser, id: string) {
    await this.getVisible(user, id);
    const complaint = await this.prisma.complaint.findUniqueOrThrow({
      where: { id },
      include: {
        assignedTo: USER_SUMMARY,
        createdBy: USER_SUMMARY,
        actionPlan: { select: { id: true, title: true } },
        activity: { select: { id: true, title: true } },
        events: { orderBy: { createdAt: 'asc' }, include: { user: USER_SUMMARY } },
      },
    });
    return {
      ...complaint,
      permissions: {
        process: this.isManager(user) || complaint.assignedToId === user.id,
        manage: this.isManager(user),
        delete: this.roleIn(user, ['Administrateur']),
      },
    };
  }

  /** Membres actifs à qui assigner une plainte. */
  assignees(user: SessionUser) {
    return this.prisma.user.findMany({
      where: { organizationId: user.organizationId, deletedAt: null, isActive: true },
      select: { id: true, firstName: true, lastName: true, role: { select: { name: true } } },
      orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
    });
  }

  // ─── Écriture ──────────────────────────────────────────────────────────────

  async create(user: SessionUser, dto: CreateComplaintDto) {
    await this.assertLinks(user.organizationId, dto.actionPlanId, dto.activityId);
    const assignee = dto.assignedToId ? await this.assertAssignee(user.organizationId, dto.assignedToId) : null;
    if (assignee && !this.isManager(user)) {
      throw new ForbiddenException("Seuls l'administrateur, le coordinateur ou le responsable de projet peuvent assigner une plainte.");
    }

    const severity = (dto.severity ?? 'MOYENNE') as ComplaintSeverity;
    const sensitive = this.isSensitive(dto.category, dto.sensitive);
    const receivedAt = dto.receivedAt ? new Date(dto.receivedAt) : new Date();
    if (receivedAt.getTime() > Date.now() + 60_000) throw new BadRequestException('La date de réception ne peut pas être dans le futur');

    const complaint = await this.prisma.complaint.create({
      data: {
        organizationId: user.organizationId,
        reference: await this.generateReference(),
        type: dto.type,
        category: dto.category,
        channel: dto.channel,
        severity,
        sensitive,
        subject: dto.subject,
        description: dto.description,
        ...this.complainant(dto),
        actionPlanId: dto.actionPlanId ?? null,
        activityId: dto.activityId ?? null,
        status: assignee ? 'EN_TRAITEMENT' : 'RECUE',
        assignedToId: assignee?.id ?? null,
        receivedAt,
        dueDate: computeDueDate(severity, sensitive, receivedAt),
        createdById: user.id,
        events: {
          create: [
            { type: 'CREATED', toStatus: 'RECUE', userId: user.id, message: `Reçue via : ${COMPLAINT_CHANNELS[dto.channel as keyof typeof COMPLAINT_CHANNELS]}` },
            ...(assignee
              ? [{ type: 'ASSIGNED', fromStatus: 'RECUE', toStatus: 'EN_TRAITEMENT', userId: user.id, message: `Assignée à ${assignee.firstName}` }]
              : []),
          ],
        },
      },
    });

    await this.trace(user, complaint, 'COMPLAINT_CREATED');
    await this.notifyNewComplaint(complaint, user.id);
    if (assignee && assignee.id !== user.id) await this.notifyAssigned(complaint, assignee);
    if (complaint.sensitive && !this.canSeeSensitive(user) && complaint.assignedToId !== user.id) {
      // Enregistrée par un rôle qui ne voit pas les plaintes sensibles : seul le numéro est renvoyé
      return { id: complaint.id, reference: complaint.reference, sensitive: true, restricted: true };
    }
    return this.findOne(user, complaint.id);
  }

  async update(user: SessionUser, id: string, dto: UpdateComplaintDto) {
    const current = await this.getVisible(user, id);
    this.assertManager(user);
    await this.assertLinks(user.organizationId, dto.actionPlanId, dto.activityId);

    const category = dto.category ?? current.category;
    // Une catégorie sensible reste sensible ; sinon l'indicateur suit la demande (ou reste inchangé)
    const sensitive = COMPLAINT_CATEGORIES[category as ComplaintCategory]?.sensitive
      ? true
      : dto.sensitive ?? current.sensitive;

    const data: Prisma.ComplaintUncheckedUpdateInput = {
      type: dto.type,
      category: dto.category,
      channel: dto.channel,
      severity: dto.severity,
      sensitive,
      subject: dto.subject,
      description: dto.description,
      actionPlanId: dto.actionPlanId,
      activityId: dto.activityId,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
    };
    const touchesComplainant = ['isAnonymous', 'complainantName', 'complainantPhone', 'complainantEmail', 'complainantLocality']
      .some((k) => (dto as Record<string, unknown>)[k] !== undefined);
    if (touchesComplainant) {
      Object.assign(data, this.complainant({
        isAnonymous: dto.isAnonymous ?? current.isAnonymous,
        complainantName: dto.complainantName ?? current.complainantName ?? undefined,
        complainantPhone: dto.complainantPhone ?? current.complainantPhone ?? undefined,
        complainantEmail: dto.complainantEmail ?? current.complainantEmail ?? undefined,
        complainantLocality: dto.complainantLocality ?? current.complainantLocality ?? undefined,
      }));
    }

    const updated = await this.prisma.complaint.update({
      where: { id },
      data: { ...data, events: { create: { type: 'UPDATED', userId: user.id, message: 'Informations modifiées' } } },
    });
    await this.trace(user, updated, 'COMPLAINT_UPDATED');
    if (updated.sensitive && !this.canSeeSensitive(user) && updated.assignedToId !== user.id) {
      // Marquée sensible par un rôle qui n'y a plus accès
      return { id: updated.id, reference: updated.reference, sensitive: true, restricted: true };
    }
    return this.findOne(user, id);
  }

  async changeStatus(user: SessionUser, id: string, dto: ChangeComplaintStatusDto) {
    const current = await this.getVisible(user, id);
    this.assertCanProcess(user, current);
    const from = current.status as ComplaintStatus;
    const to = dto.status as ComplaintStatus;

    if (from === to) throw new BadRequestException(`La plainte est déjà « ${COMPLAINT_STATUSES[to]} »`);
    if (!STATUS_TRANSITIONS[from]?.includes(to)) {
      throw new BadRequestException(`Passage de « ${COMPLAINT_STATUSES[from]} » à « ${COMPLAINT_STATUSES[to]} » impossible`);
    }
    if (from === 'CLOTUREE' && !this.isManager(user)) {
      throw new ForbiddenException('Seuls les gestionnaires peuvent rouvrir une plainte clôturée.');
    }
    const needsResponse = STATUSES_REQUIRING_RESPONSE.includes(to);
    if (needsResponse && (!dto.resolution || dto.resolution.length < 5)) {
      throw new BadRequestException(
        to === 'RESOLUE'
          ? 'Indiquez la réponse apportée au plaignant pour résoudre la plainte'
          : 'Indiquez le motif du rejet communiqué au plaignant',
      );
    }

    const now = new Date();
    const reopening = to === 'EN_TRAITEMENT' && ['RESOLUE', 'REJETEE', 'CLOTUREE'].includes(from);
    const updated = await this.prisma.complaint.update({
      where: { id },
      data: {
        status: to,
        resolution: needsResponse ? dto.resolution : undefined,
        resolvedAt: needsResponse ? now : reopening ? null : undefined,
        closedAt: to === 'CLOTUREE' ? now : reopening ? null : undefined,
        events: {
          create: {
            type: 'STATUS_CHANGED',
            fromStatus: from,
            toStatus: to,
            userId: user.id,
            message: [needsResponse ? `Réponse au plaignant : ${dto.resolution}` : null, dto.message]
              .filter(Boolean)
              .join('\n\n') || null,
          },
        },
      },
    });
    await this.trace(user, updated, 'COMPLAINT_STATUS_CHANGED', { from, to });
    return this.findOne(user, id);
  }

  async assign(user: SessionUser, id: string, assignedToId: string | null) {
    const current = await this.getVisible(user, id);
    this.assertManager(user);
    if (current.assignedToId === assignedToId) return this.findOne(user, id);
    const assignee = assignedToId ? await this.assertAssignee(user.organizationId, assignedToId) : null;
    // Une plainte reçue passe en traitement dès qu'elle est confiée à quelqu'un
    const toStatus = assignee && current.status === 'RECUE' ? 'EN_TRAITEMENT' : current.status;

    const updated = await this.prisma.complaint.update({
      where: { id },
      data: {
        assignedToId: assignee?.id ?? null,
        status: toStatus,
        events: {
          create: {
            type: 'ASSIGNED',
            fromStatus: current.status,
            toStatus,
            userId: user.id,
            message: assignee ? `Assignée à ${assignee.firstName}` : 'Assignation retirée',
          },
        },
      },
    });
    await this.trace(user, updated, 'COMPLAINT_ASSIGNED');
    if (assignee && assignee.id !== user.id) await this.notifyAssigned(updated, assignee);
    return this.findOne(user, id);
  }

  async comment(user: SessionUser, id: string, message: string) {
    const current = await this.getVisible(user, id);
    this.assertCanProcess(user, current);
    await this.prisma.complaintEvent.create({ data: { complaintId: id, type: 'COMMENT', userId: user.id, message } });
    return this.findOne(user, id);
  }

  async remove(user: SessionUser, id: string) {
    const current = await this.getVisible(user, id);
    if (!this.roleIn(user, ['Administrateur'])) throw new ForbiddenException("Seul l'administrateur peut supprimer une plainte.");
    await this.prisma.complaint.update({ where: { id }, data: { deletedAt: new Date() } });
    await this.trace(user, current, 'COMPLAINT_DELETED');
  }

  // ─── Formulaire public ─────────────────────────────────────────────────────

  async publicFormSettings(user: SessionUser) {
    const org = await this.prisma.organization.findUniqueOrThrow({
      where: { id: user.organizationId },
      select: { id: true, publicComplaintsEnabled: true },
    });
    return { organizationId: org.id, enabled: org.publicComplaintsEnabled, canManage: this.roleIn(user, PUBLIC_FORM_MANAGERS) };
  }

  async togglePublicForm(user: SessionUser, enabled: boolean) {
    if (!this.roleIn(user, PUBLIC_FORM_MANAGERS)) {
      throw new ForbiddenException("Seuls l'administrateur et le coordinateur peuvent activer le formulaire public.");
    }
    await this.prisma.organization.update({ where: { id: user.organizationId }, data: { publicComplaintsEnabled: enabled } });
    return this.publicFormSettings(user);
  }

  private async publicOrganization(organizationId: string) {
    const org = await this.prisma.organization.findFirst({
      where: { id: organizationId, deletedAt: null, status: 'ACTIVE', publicComplaintsEnabled: true },
      select: { id: true, name: true, logoUrl: true, brandColor: true },
    });
    if (!org) throw new NotFoundException("Ce formulaire n'est pas disponible");
    return org;
  }

  async publicForm(organizationId: string) {
    const org = await this.publicOrganization(organizationId);
    return {
      organization: { name: org.name, logoUrl: org.logoUrl, brandColor: org.brandColor },
      types: COMPLAINT_TYPES,
      categories: Object.fromEntries(Object.entries(COMPLAINT_CATEGORIES).map(([k, v]) => [k, v.label])),
    };
  }

  async submitPublic(organizationId: string, dto: PublicComplaintDto) {
    const org = await this.publicOrganization(organizationId);
    // Robot (champ piège rempli) : réponse normale, rien n'est enregistré
    if (dto.website) {
      const fake = Array.from({ length: 8 }, () => REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)]).join('');
      return { reference: `PL-${fake}`, organizationName: org.name };
    }
    const sensitive = this.isSensitive(dto.category);
    const severity: ComplaintSeverity = sensitive ? 'ELEVEE' : 'MOYENNE';
    const complaint = await this.prisma.complaint.create({
      data: {
        organizationId: org.id,
        reference: await this.generateReference(),
        type: dto.type,
        category: dto.category,
        channel: 'FORMULAIRE_EN_LIGNE',
        severity,
        sensitive,
        subject: dto.subject,
        description: dto.description,
        ...this.complainant(dto),
        dueDate: computeDueDate(severity, sensitive),
        events: { create: { type: 'CREATED', toStatus: 'RECUE', message: 'Déposée via le formulaire public' } },
      },
    });
    await this.notifyNewComplaint(complaint, null);
    return { reference: complaint.reference, organizationName: org.name };
  }

  /** Suivi public par numéro : statut et réponse, jamais les notes internes ni l'identité. */
  async track(reference: string) {
    const complaint = await this.prisma.complaint.findFirst({
      where: { reference: reference.trim().toUpperCase(), deletedAt: null },
      select: {
        reference: true,
        type: true,
        status: true,
        receivedAt: true,
        updatedAt: true,
        resolution: true,
        resolvedAt: true,
        organization: { select: { name: true } },
      },
    });
    if (!complaint) throw new NotFoundException('Aucune plainte ne correspond à ce numéro de suivi');
    const answered = ['RESOLUE', 'REJETEE', 'CLOTUREE'].includes(complaint.status);
    return {
      reference: complaint.reference,
      organizationName: complaint.organization.name,
      type: complaint.type,
      typeLabel: COMPLAINT_TYPES[complaint.type as keyof typeof COMPLAINT_TYPES] ?? complaint.type,
      status: complaint.status,
      statusLabel: COMPLAINT_STATUSES[complaint.status as ComplaintStatus] ?? complaint.status,
      receivedAt: complaint.receivedAt,
      lastUpdate: complaint.updatedAt,
      response: answered ? complaint.resolution : null,
      respondedAt: answered ? complaint.resolvedAt : null,
    };
  }

  // ─── Notifications ─────────────────────────────────────────────────────────

  private async notifyNewComplaint(
    complaint: { id: string; organizationId: string; reference: string; type: string; category: string; subject: string; sensitive: boolean; severity: string },
    excludeUserId: string | null,
  ) {
    try {
      const recipients = await this.prisma.user.findMany({
        where: {
          organizationId: complaint.organizationId,
          deletedAt: null,
          isActive: true,
          role: { name: { in: SENSITIVE_READERS } },
          ...(excludeUserId ? { NOT: { id: excludeUserId } } : {}),
        },
        select: { email: true, firstName: true },
      });
      for (const r of recipients) {
        await this.notifications.sendComplaintReceived({
          email: r.email,
          firstName: r.firstName,
          reference: complaint.reference,
          typeLabel: COMPLAINT_TYPES[complaint.type as keyof typeof COMPLAINT_TYPES] ?? complaint.type,
          categoryLabel: COMPLAINT_CATEGORIES[complaint.category as ComplaintCategory]?.label ?? complaint.category,
          severityLabel: COMPLAINT_SEVERITIES[complaint.severity as ComplaintSeverity] ?? complaint.severity,
          subject: complaint.sensitive ? null : complaint.subject,
          sensitive: complaint.sensitive,
          complaintId: complaint.id,
        });
      }
    } catch (error) {
      this.logger.error(`Notification de la plainte ${complaint.reference} non envoyée : ${error}`);
    }
  }

  private async notifyAssigned(
    complaint: { id: string; reference: string; subject: string; sensitive: boolean; dueDate: Date },
    assignee: { email: string; firstName: string },
  ) {
    try {
      await this.notifications.sendComplaintAssigned({
        email: assignee.email,
        firstName: assignee.firstName,
        reference: complaint.reference,
        subject: complaint.sensitive ? null : complaint.subject,
        dueDate: complaint.dueDate,
        complaintId: complaint.id,
      });
    } catch (error) {
      this.logger.error(`Notification d'assignation ${complaint.reference} non envoyée : ${error}`);
    }
  }
}
