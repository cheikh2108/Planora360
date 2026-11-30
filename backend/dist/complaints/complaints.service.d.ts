import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ChangeComplaintStatusDto, CreateComplaintDto, ListComplaintsQueryDto, PublicComplaintDto, UpdateComplaintDto } from './dto/complaint.dto';
type SessionUser = {
    id: string;
    organizationId: string;
    role?: any;
    firstName?: string;
    lastName?: string;
};
export declare class ComplaintsService {
    private prisma;
    private audit;
    private notifications;
    private readonly logger;
    constructor(prisma: PrismaService, audit: AuditService, notifications: NotificationsService);
    private roleIn;
    canSeeSensitive(user: SessionUser): boolean;
    isManager(user: SessionUser): boolean;
    private visibilityWhere;
    private getVisible;
    private assertCanProcess;
    private assertManager;
    private generateReference;
    private assertLinks;
    private assertAssignee;
    private complainant;
    private isSensitive;
    private trace;
    list(user: SessionUser, q: ListComplaintsQueryDto): Promise<{
        data: {
            actionPlan: {
                id: string;
                title: string;
            } | null;
            activity: {
                id: string;
                title: string;
            } | null;
            id: string;
            status: string;
            type: string;
            severity: string;
            resolvedAt: Date | null;
            subject: string;
            dueDate: Date;
            reference: string;
            isAnonymous: boolean;
            complainantName: string | null;
            category: string;
            channel: string;
            sensitive: boolean;
            receivedAt: Date;
            assignedTo: {
                id: string;
                firstName: string;
                lastName: string;
            } | null;
        }[];
        total: number;
        page: number;
        limit: number;
    }>;
    stats(user: SessionUser): Promise<{
        total: unknown;
        open: any;
        overdue: number;
        receivedThisMonth: number;
        avgResolutionDays: number | null;
        resolvedOnTimeRate: number | null;
        byStatus: any;
        byType: any;
        byCategory: any;
        byChannel: any;
    }>;
    findOne(user: SessionUser, id: string): Promise<{
        permissions: {
            process: boolean;
            manage: boolean;
            delete: boolean;
        };
        actionPlan: {
            id: string;
            title: string;
        } | null;
        activity: {
            id: string;
            title: string;
        } | null;
        events: ({
            user: {
                id: string;
                firstName: string;
                lastName: string;
            } | null;
        } & {
            message: string | null;
            id: string;
            createdAt: Date;
            userId: string | null;
            type: string;
            complaintId: string;
            fromStatus: string | null;
            toStatus: string | null;
        })[];
        createdBy: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        assignedTo: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        organizationId: string;
        activityId: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
        status: string;
        type: string;
        severity: string;
        description: string;
        resolvedAt: Date | null;
        resolution: string | null;
        subject: string;
        dueDate: Date;
        createdById: string | null;
        reference: string;
        actionPlanId: string | null;
        isAnonymous: boolean;
        complainantName: string | null;
        complainantPhone: string | null;
        complainantEmail: string | null;
        complainantLocality: string | null;
        category: string;
        channel: string;
        sensitive: boolean;
        receivedAt: Date;
        assignedToId: string | null;
        closedAt: Date | null;
    }>;
    assignees(user: SessionUser): Prisma.PrismaPromise<{
        role: {
            name: string;
        };
        id: string;
        firstName: string;
        lastName: string;
    }[]>;
    create(user: SessionUser, dto: CreateComplaintDto): Promise<{
        permissions: {
            process: boolean;
            manage: boolean;
            delete: boolean;
        };
        actionPlan: {
            id: string;
            title: string;
        } | null;
        activity: {
            id: string;
            title: string;
        } | null;
        events: ({
            user: {
                id: string;
                firstName: string;
                lastName: string;
            } | null;
        } & {
            message: string | null;
            id: string;
            createdAt: Date;
            userId: string | null;
            type: string;
            complaintId: string;
            fromStatus: string | null;
            toStatus: string | null;
        })[];
        createdBy: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        assignedTo: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        organizationId: string;
        activityId: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
        status: string;
        type: string;
        severity: string;
        description: string;
        resolvedAt: Date | null;
        resolution: string | null;
        subject: string;
        dueDate: Date;
        createdById: string | null;
        reference: string;
        actionPlanId: string | null;
        isAnonymous: boolean;
        complainantName: string | null;
        complainantPhone: string | null;
        complainantEmail: string | null;
        complainantLocality: string | null;
        category: string;
        channel: string;
        sensitive: boolean;
        receivedAt: Date;
        assignedToId: string | null;
        closedAt: Date | null;
    } | {
        id: string;
        reference: string;
        sensitive: boolean;
        restricted: boolean;
    }>;
    update(user: SessionUser, id: string, dto: UpdateComplaintDto): Promise<{
        permissions: {
            process: boolean;
            manage: boolean;
            delete: boolean;
        };
        actionPlan: {
            id: string;
            title: string;
        } | null;
        activity: {
            id: string;
            title: string;
        } | null;
        events: ({
            user: {
                id: string;
                firstName: string;
                lastName: string;
            } | null;
        } & {
            message: string | null;
            id: string;
            createdAt: Date;
            userId: string | null;
            type: string;
            complaintId: string;
            fromStatus: string | null;
            toStatus: string | null;
        })[];
        createdBy: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        assignedTo: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        organizationId: string;
        activityId: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
        status: string;
        type: string;
        severity: string;
        description: string;
        resolvedAt: Date | null;
        resolution: string | null;
        subject: string;
        dueDate: Date;
        createdById: string | null;
        reference: string;
        actionPlanId: string | null;
        isAnonymous: boolean;
        complainantName: string | null;
        complainantPhone: string | null;
        complainantEmail: string | null;
        complainantLocality: string | null;
        category: string;
        channel: string;
        sensitive: boolean;
        receivedAt: Date;
        assignedToId: string | null;
        closedAt: Date | null;
    } | {
        id: string;
        reference: string;
        sensitive: boolean;
        restricted: boolean;
    }>;
    changeStatus(user: SessionUser, id: string, dto: ChangeComplaintStatusDto): Promise<{
        permissions: {
            process: boolean;
            manage: boolean;
            delete: boolean;
        };
        actionPlan: {
            id: string;
            title: string;
        } | null;
        activity: {
            id: string;
            title: string;
        } | null;
        events: ({
            user: {
                id: string;
                firstName: string;
                lastName: string;
            } | null;
        } & {
            message: string | null;
            id: string;
            createdAt: Date;
            userId: string | null;
            type: string;
            complaintId: string;
            fromStatus: string | null;
            toStatus: string | null;
        })[];
        createdBy: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        assignedTo: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        organizationId: string;
        activityId: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
        status: string;
        type: string;
        severity: string;
        description: string;
        resolvedAt: Date | null;
        resolution: string | null;
        subject: string;
        dueDate: Date;
        createdById: string | null;
        reference: string;
        actionPlanId: string | null;
        isAnonymous: boolean;
        complainantName: string | null;
        complainantPhone: string | null;
        complainantEmail: string | null;
        complainantLocality: string | null;
        category: string;
        channel: string;
        sensitive: boolean;
        receivedAt: Date;
        assignedToId: string | null;
        closedAt: Date | null;
    }>;
    assign(user: SessionUser, id: string, assignedToId: string | null): Promise<{
        permissions: {
            process: boolean;
            manage: boolean;
            delete: boolean;
        };
        actionPlan: {
            id: string;
            title: string;
        } | null;
        activity: {
            id: string;
            title: string;
        } | null;
        events: ({
            user: {
                id: string;
                firstName: string;
                lastName: string;
            } | null;
        } & {
            message: string | null;
            id: string;
            createdAt: Date;
            userId: string | null;
            type: string;
            complaintId: string;
            fromStatus: string | null;
            toStatus: string | null;
        })[];
        createdBy: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        assignedTo: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        organizationId: string;
        activityId: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
        status: string;
        type: string;
        severity: string;
        description: string;
        resolvedAt: Date | null;
        resolution: string | null;
        subject: string;
        dueDate: Date;
        createdById: string | null;
        reference: string;
        actionPlanId: string | null;
        isAnonymous: boolean;
        complainantName: string | null;
        complainantPhone: string | null;
        complainantEmail: string | null;
        complainantLocality: string | null;
        category: string;
        channel: string;
        sensitive: boolean;
        receivedAt: Date;
        assignedToId: string | null;
        closedAt: Date | null;
    }>;
    comment(user: SessionUser, id: string, message: string): Promise<{
        permissions: {
            process: boolean;
            manage: boolean;
            delete: boolean;
        };
        actionPlan: {
            id: string;
            title: string;
        } | null;
        activity: {
            id: string;
            title: string;
        } | null;
        events: ({
            user: {
                id: string;
                firstName: string;
                lastName: string;
            } | null;
        } & {
            message: string | null;
            id: string;
            createdAt: Date;
            userId: string | null;
            type: string;
            complaintId: string;
            fromStatus: string | null;
            toStatus: string | null;
        })[];
        createdBy: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        assignedTo: {
            id: string;
            firstName: string;
            lastName: string;
        } | null;
        organizationId: string;
        activityId: string | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
        status: string;
        type: string;
        severity: string;
        description: string;
        resolvedAt: Date | null;
        resolution: string | null;
        subject: string;
        dueDate: Date;
        createdById: string | null;
        reference: string;
        actionPlanId: string | null;
        isAnonymous: boolean;
        complainantName: string | null;
        complainantPhone: string | null;
        complainantEmail: string | null;
        complainantLocality: string | null;
        category: string;
        channel: string;
        sensitive: boolean;
        receivedAt: Date;
        assignedToId: string | null;
        closedAt: Date | null;
    }>;
    remove(user: SessionUser, id: string): Promise<void>;
    publicFormSettings(user: SessionUser): Promise<{
        organizationId: string;
        enabled: boolean;
        canManage: boolean;
    }>;
    togglePublicForm(user: SessionUser, enabled: boolean): Promise<{
        organizationId: string;
        enabled: boolean;
        canManage: boolean;
    }>;
    private publicOrganization;
    publicForm(organizationId: string): Promise<{
        organization: {
            name: string;
            logoUrl: string | null;
            brandColor: string | null;
        };
        types: {
            readonly PLAINTE: "Plainte";
            readonly RECLAMATION: "Réclamation";
            readonly FEEDBACK: "Feedback";
            readonly SUGGESTION: "Suggestion";
        };
        categories: {
            [k: string]: "Ciblage / sélection des bénéficiaires" | "Qualité des services ou des travaux" | "Retards ou non-réalisation" | "Comportement du personnel" | "Foncier / indemnisation" | "Environnement, santé et sécurité" | "Paiements / per diem" | "Violences basées sur le genre, exploitation ou harcèlement sexuels" | "Fraude ou corruption" | "Autre";
        };
    }>;
    submitPublic(organizationId: string, dto: PublicComplaintDto): Promise<{
        reference: string;
        organizationName: string;
    }>;
    track(reference: string): Promise<{
        reference: string;
        organizationName: string;
        type: string;
        typeLabel: "Plainte" | "Réclamation" | "Feedback" | "Suggestion";
        status: string;
        statusLabel: "Rejetée" | "Reçue" | "En traitement" | "Résolue" | "Clôturée";
        receivedAt: Date;
        lastUpdate: Date;
        response: string | null;
        respondedAt: Date | null;
    }>;
    private notifyNewComplaint;
    private notifyAssigned;
}
export {};
