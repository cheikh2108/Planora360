"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var ComplaintsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComplaintsService = void 0;
const common_1 = require("@nestjs/common");
const crypto_1 = require("crypto");
const prisma_service_1 = require("../common/prisma/prisma.service");
const roles_guard_1 = require("../common/guards/roles.guard");
const audit_service_1 = require("../audit/audit.service");
const notifications_service_1 = require("../notifications/notifications.service");
const complaint_constants_1 = require("./complaint-constants");
const USER_SUMMARY = { select: { id: true, firstName: true, lastName: true } };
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
};
const REFERENCE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
let ComplaintsService = ComplaintsService_1 = class ComplaintsService {
    prisma;
    audit;
    notifications;
    logger = new common_1.Logger(ComplaintsService_1.name);
    constructor(prisma, audit, notifications) {
        this.prisma = prisma;
        this.audit = audit;
        this.notifications = notifications;
    }
    roleIn(user, roles) {
        if ((0, roles_guard_1.isSuperAdmin)(user))
            return true;
        const role = (0, roles_guard_1.systemRoleName)(user);
        return !!role && roles.includes(role);
    }
    canSeeSensitive(user) {
        return this.roleIn(user, complaint_constants_1.SENSITIVE_READERS);
    }
    isManager(user) {
        return this.roleIn(user, complaint_constants_1.COMPLAINT_MANAGERS);
    }
    visibilityWhere(user) {
        const base = { organizationId: user.organizationId, deletedAt: null };
        if (this.canSeeSensitive(user))
            return base;
        return { ...base, OR: [{ sensitive: false }, { assignedToId: user.id }] };
    }
    async getVisible(user, id) {
        const complaint = await this.prisma.complaint.findFirst({ where: { id, ...this.visibilityWhere(user) } });
        if (!complaint)
            throw new common_1.NotFoundException('Plainte introuvable');
        return complaint;
    }
    assertCanProcess(user, complaint) {
        if (this.isManager(user) || complaint.assignedToId === user.id)
            return;
        throw new common_1.ForbiddenException("Seuls l'administrateur, le coordinateur, le responsable de projet ou la personne assignée peuvent traiter cette plainte.");
    }
    assertManager(user) {
        if (!this.isManager(user)) {
            throw new common_1.ForbiddenException("Action réservée à l'administrateur, au coordinateur ou au responsable de projet.");
        }
    }
    async generateReference() {
        for (let attempt = 0; attempt < 5; attempt++) {
            let code = '';
            for (let i = 0; i < 8; i++)
                code += REFERENCE_ALPHABET[(0, crypto_1.randomInt)(REFERENCE_ALPHABET.length)];
            const reference = `PL-${code}`;
            const exists = await this.prisma.complaint.findUnique({ where: { reference }, select: { id: true } });
            if (!exists)
                return reference;
        }
        throw new Error('Impossible de générer un numéro de suivi unique');
    }
    async assertLinks(organizationId, actionPlanId, activityId) {
        if (actionPlanId) {
            const plan = await this.prisma.actionPlan.findFirst({ where: { id: actionPlanId, organizationId }, select: { id: true } });
            if (!plan)
                throw new common_1.BadRequestException("Le plan d'action indiqué n'existe pas dans votre organisation");
        }
        if (activityId) {
            const activity = await this.prisma.activity.findFirst({ where: { id: activityId, organizationId }, select: { id: true } });
            if (!activity)
                throw new common_1.BadRequestException("L'activité indiquée n'existe pas dans votre organisation");
        }
    }
    async assertAssignee(organizationId, userId) {
        const assignee = await this.prisma.user.findFirst({
            where: { id: userId, organizationId, deletedAt: null, isActive: true },
            select: { id: true, email: true, firstName: true },
        });
        if (!assignee)
            throw new common_1.BadRequestException("La personne choisie n'est pas un membre actif de votre organisation");
        return assignee;
    }
    complainant(dto) {
        const anonymous = !!dto.isAnonymous;
        return {
            isAnonymous: anonymous,
            complainantName: anonymous ? null : dto.complainantName ?? null,
            complainantPhone: anonymous ? null : dto.complainantPhone ?? null,
            complainantEmail: anonymous ? null : dto.complainantEmail ?? null,
            complainantLocality: dto.complainantLocality ?? null,
        };
    }
    isSensitive(category, requested) {
        return complaint_constants_1.COMPLAINT_CATEGORIES[category]?.sensitive || !!requested;
    }
    async trace(user, complaint, action, extra = {}) {
        if (complaint.sensitive)
            return;
        try {
            await this.audit.log({
                organizationId: user.organizationId,
                userId: user.id,
                action,
                entityType: 'Complaint',
                entityId: complaint.id,
                metadata: { reference: complaint.reference, title: complaint.subject, ...extra },
            });
        }
        catch (error) {
            this.logger.warn(`Journal non écrit pour ${complaint.reference} : ${error}`);
        }
    }
    async list(user, q) {
        const page = q.page ?? 1;
        const limit = q.limit ?? 20;
        const where = { AND: [this.visibilityWhere(user)] };
        const and = where.AND;
        if (q.status)
            and.push({ status: q.status });
        if (q.state === 'open')
            and.push({ status: { in: complaint_constants_1.OPEN_STATUSES } });
        if (q.type)
            and.push({ type: q.type });
        if (q.category)
            and.push({ category: q.category });
        if (q.severity)
            and.push({ severity: q.severity });
        if (q.actionPlanId)
            and.push({ actionPlanId: q.actionPlanId });
        if (q.mine === 'true')
            and.push({ assignedToId: user.id });
        if (q.overdue === 'true')
            and.push({ status: { in: complaint_constants_1.OPEN_STATUSES }, dueDate: { lt: new Date() } });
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
    async stats(user) {
        const where = this.visibilityWhere(user);
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const [byStatus, byType, byCategory, byChannel, overdue, receivedThisMonth, resolved] = await Promise.all([
            this.prisma.complaint.groupBy({ by: ['status'], where, _count: { _all: true } }),
            this.prisma.complaint.groupBy({ by: ['type'], where, _count: { _all: true } }),
            this.prisma.complaint.groupBy({ by: ['category'], where, _count: { _all: true } }),
            this.prisma.complaint.groupBy({ by: ['channel'], where, _count: { _all: true } }),
            this.prisma.complaint.count({ where: { ...where, status: { in: complaint_constants_1.OPEN_STATUSES }, dueDate: { lt: now } } }),
            this.prisma.complaint.count({ where: { ...where, receivedAt: { gte: monthStart } } }),
            this.prisma.complaint.findMany({
                where: { ...where, resolvedAt: { not: null } },
                select: { receivedAt: true, resolvedAt: true, dueDate: true },
            }),
        ]);
        const toMap = (rows, key) => Object.fromEntries(rows.map((r) => [r[key], r._count._all]));
        const statusCounts = toMap(byStatus, 'status');
        const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);
        const open = complaint_constants_1.OPEN_STATUSES.reduce((sum, s) => sum + (statusCounts[s] ?? 0), 0);
        const day = 24 * 3600 * 1000;
        const avgResolutionDays = resolved.length
            ? Math.round((resolved.reduce((sum, r) => sum + (r.resolvedAt.getTime() - r.receivedAt.getTime()), 0) / resolved.length / day) * 10) / 10
            : null;
        const resolvedOnTime = resolved.filter((r) => r.resolvedAt <= r.dueDate).length;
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
    async findOne(user, id) {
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
    assignees(user) {
        return this.prisma.user.findMany({
            where: { organizationId: user.organizationId, deletedAt: null, isActive: true },
            select: { id: true, firstName: true, lastName: true, role: { select: { name: true } } },
            orderBy: [{ firstName: 'asc' }, { lastName: 'asc' }],
        });
    }
    async create(user, dto) {
        await this.assertLinks(user.organizationId, dto.actionPlanId, dto.activityId);
        const assignee = dto.assignedToId ? await this.assertAssignee(user.organizationId, dto.assignedToId) : null;
        if (assignee && !this.isManager(user)) {
            throw new common_1.ForbiddenException("Seuls l'administrateur, le coordinateur ou le responsable de projet peuvent assigner une plainte.");
        }
        const severity = (dto.severity ?? 'MOYENNE');
        const sensitive = this.isSensitive(dto.category, dto.sensitive);
        const receivedAt = dto.receivedAt ? new Date(dto.receivedAt) : new Date();
        if (receivedAt.getTime() > Date.now() + 60_000)
            throw new common_1.BadRequestException('La date de réception ne peut pas être dans le futur');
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
                dueDate: (0, complaint_constants_1.computeDueDate)(severity, sensitive, receivedAt),
                createdById: user.id,
                events: {
                    create: [
                        { type: 'CREATED', toStatus: 'RECUE', userId: user.id, message: `Reçue via : ${complaint_constants_1.COMPLAINT_CHANNELS[dto.channel]}` },
                        ...(assignee
                            ? [{ type: 'ASSIGNED', fromStatus: 'RECUE', toStatus: 'EN_TRAITEMENT', userId: user.id, message: `Assignée à ${assignee.firstName}` }]
                            : []),
                    ],
                },
            },
        });
        await this.trace(user, complaint, 'COMPLAINT_CREATED');
        await this.notifyNewComplaint(complaint, user.id);
        if (assignee && assignee.id !== user.id)
            await this.notifyAssigned(complaint, assignee);
        if (complaint.sensitive && !this.canSeeSensitive(user) && complaint.assignedToId !== user.id) {
            return { id: complaint.id, reference: complaint.reference, sensitive: true, restricted: true };
        }
        return this.findOne(user, complaint.id);
    }
    async update(user, id, dto) {
        const current = await this.getVisible(user, id);
        this.assertManager(user);
        await this.assertLinks(user.organizationId, dto.actionPlanId, dto.activityId);
        const category = dto.category ?? current.category;
        const sensitive = complaint_constants_1.COMPLAINT_CATEGORIES[category]?.sensitive
            ? true
            : dto.sensitive ?? current.sensitive;
        const data = {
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
            .some((k) => dto[k] !== undefined);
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
            return { id: updated.id, reference: updated.reference, sensitive: true, restricted: true };
        }
        return this.findOne(user, id);
    }
    async changeStatus(user, id, dto) {
        const current = await this.getVisible(user, id);
        this.assertCanProcess(user, current);
        const from = current.status;
        const to = dto.status;
        if (from === to)
            throw new common_1.BadRequestException(`La plainte est déjà « ${complaint_constants_1.COMPLAINT_STATUSES[to]} »`);
        if (!complaint_constants_1.STATUS_TRANSITIONS[from]?.includes(to)) {
            throw new common_1.BadRequestException(`Passage de « ${complaint_constants_1.COMPLAINT_STATUSES[from]} » à « ${complaint_constants_1.COMPLAINT_STATUSES[to]} » impossible`);
        }
        if (from === 'CLOTUREE' && !this.isManager(user)) {
            throw new common_1.ForbiddenException('Seuls les gestionnaires peuvent rouvrir une plainte clôturée.');
        }
        const needsResponse = complaint_constants_1.STATUSES_REQUIRING_RESPONSE.includes(to);
        if (needsResponse && (!dto.resolution || dto.resolution.length < 5)) {
            throw new common_1.BadRequestException(to === 'RESOLUE'
                ? 'Indiquez la réponse apportée au plaignant pour résoudre la plainte'
                : 'Indiquez le motif du rejet communiqué au plaignant');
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
    async assign(user, id, assignedToId) {
        const current = await this.getVisible(user, id);
        this.assertManager(user);
        if (current.assignedToId === assignedToId)
            return this.findOne(user, id);
        const assignee = assignedToId ? await this.assertAssignee(user.organizationId, assignedToId) : null;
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
        if (assignee && assignee.id !== user.id)
            await this.notifyAssigned(updated, assignee);
        return this.findOne(user, id);
    }
    async comment(user, id, message) {
        const current = await this.getVisible(user, id);
        this.assertCanProcess(user, current);
        await this.prisma.complaintEvent.create({ data: { complaintId: id, type: 'COMMENT', userId: user.id, message } });
        return this.findOne(user, id);
    }
    async remove(user, id) {
        const current = await this.getVisible(user, id);
        if (!this.roleIn(user, ['Administrateur']))
            throw new common_1.ForbiddenException("Seul l'administrateur peut supprimer une plainte.");
        await this.prisma.complaint.update({ where: { id }, data: { deletedAt: new Date() } });
        await this.trace(user, current, 'COMPLAINT_DELETED');
    }
    async publicFormSettings(user) {
        const org = await this.prisma.organization.findUniqueOrThrow({
            where: { id: user.organizationId },
            select: { id: true, publicComplaintsEnabled: true },
        });
        return { organizationId: org.id, enabled: org.publicComplaintsEnabled, canManage: this.roleIn(user, complaint_constants_1.PUBLIC_FORM_MANAGERS) };
    }
    async togglePublicForm(user, enabled) {
        if (!this.roleIn(user, complaint_constants_1.PUBLIC_FORM_MANAGERS)) {
            throw new common_1.ForbiddenException("Seuls l'administrateur et le coordinateur peuvent activer le formulaire public.");
        }
        await this.prisma.organization.update({ where: { id: user.organizationId }, data: { publicComplaintsEnabled: enabled } });
        return this.publicFormSettings(user);
    }
    async publicOrganization(organizationId) {
        const org = await this.prisma.organization.findFirst({
            where: { id: organizationId, deletedAt: null, status: 'ACTIVE', publicComplaintsEnabled: true },
            select: { id: true, name: true, logoUrl: true, brandColor: true },
        });
        if (!org)
            throw new common_1.NotFoundException("Ce formulaire n'est pas disponible");
        return org;
    }
    async publicForm(organizationId) {
        const org = await this.publicOrganization(organizationId);
        return {
            organization: { name: org.name, logoUrl: org.logoUrl, brandColor: org.brandColor },
            types: complaint_constants_1.COMPLAINT_TYPES,
            categories: Object.fromEntries(Object.entries(complaint_constants_1.COMPLAINT_CATEGORIES).map(([k, v]) => [k, v.label])),
        };
    }
    async submitPublic(organizationId, dto) {
        const org = await this.publicOrganization(organizationId);
        if (dto.website) {
            const fake = Array.from({ length: 8 }, () => REFERENCE_ALPHABET[(0, crypto_1.randomInt)(REFERENCE_ALPHABET.length)]).join('');
            return { reference: `PL-${fake}`, organizationName: org.name };
        }
        const sensitive = this.isSensitive(dto.category);
        const severity = sensitive ? 'ELEVEE' : 'MOYENNE';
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
                dueDate: (0, complaint_constants_1.computeDueDate)(severity, sensitive),
                events: { create: { type: 'CREATED', toStatus: 'RECUE', message: 'Déposée via le formulaire public' } },
            },
        });
        await this.notifyNewComplaint(complaint, null);
        return { reference: complaint.reference, organizationName: org.name };
    }
    async track(reference) {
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
        if (!complaint)
            throw new common_1.NotFoundException('Aucune plainte ne correspond à ce numéro de suivi');
        const answered = ['RESOLUE', 'REJETEE', 'CLOTUREE'].includes(complaint.status);
        return {
            reference: complaint.reference,
            organizationName: complaint.organization.name,
            type: complaint.type,
            typeLabel: complaint_constants_1.COMPLAINT_TYPES[complaint.type] ?? complaint.type,
            status: complaint.status,
            statusLabel: complaint_constants_1.COMPLAINT_STATUSES[complaint.status] ?? complaint.status,
            receivedAt: complaint.receivedAt,
            lastUpdate: complaint.updatedAt,
            response: answered ? complaint.resolution : null,
            respondedAt: answered ? complaint.resolvedAt : null,
        };
    }
    async notifyNewComplaint(complaint, excludeUserId) {
        try {
            const recipients = await this.prisma.user.findMany({
                where: {
                    organizationId: complaint.organizationId,
                    deletedAt: null,
                    isActive: true,
                    role: { name: { in: complaint_constants_1.SENSITIVE_READERS } },
                    ...(excludeUserId ? { NOT: { id: excludeUserId } } : {}),
                },
                select: { email: true, firstName: true },
            });
            for (const r of recipients) {
                await this.notifications.sendComplaintReceived({
                    email: r.email,
                    firstName: r.firstName,
                    reference: complaint.reference,
                    typeLabel: complaint_constants_1.COMPLAINT_TYPES[complaint.type] ?? complaint.type,
                    categoryLabel: complaint_constants_1.COMPLAINT_CATEGORIES[complaint.category]?.label ?? complaint.category,
                    severityLabel: complaint_constants_1.COMPLAINT_SEVERITIES[complaint.severity] ?? complaint.severity,
                    subject: complaint.sensitive ? null : complaint.subject,
                    sensitive: complaint.sensitive,
                    complaintId: complaint.id,
                });
            }
        }
        catch (error) {
            this.logger.error(`Notification de la plainte ${complaint.reference} non envoyée : ${error}`);
        }
    }
    async notifyAssigned(complaint, assignee) {
        try {
            await this.notifications.sendComplaintAssigned({
                email: assignee.email,
                firstName: assignee.firstName,
                reference: complaint.reference,
                subject: complaint.sensitive ? null : complaint.subject,
                dueDate: complaint.dueDate,
                complaintId: complaint.id,
            });
        }
        catch (error) {
            this.logger.error(`Notification d'assignation ${complaint.reference} non envoyée : ${error}`);
        }
    }
};
exports.ComplaintsService = ComplaintsService;
exports.ComplaintsService = ComplaintsService = ComplaintsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        audit_service_1.AuditService,
        notifications_service_1.NotificationsService])
], ComplaintsService);
//# sourceMappingURL=complaints.service.js.map