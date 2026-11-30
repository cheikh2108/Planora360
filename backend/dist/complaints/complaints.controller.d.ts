import { ComplaintsService } from './complaints.service';
import { AssignComplaintDto, ChangeComplaintStatusDto, ComplaintCommentDto, CreateComplaintDto, ListComplaintsQueryDto, TogglePublicFormDto, UpdateComplaintDto } from './dto/complaint.dto';
export declare class ComplaintsController {
    private readonly complaints;
    constructor(complaints: ComplaintsService);
    list(user: any, query: ListComplaintsQueryDto): Promise<{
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
    stats(user: any): Promise<{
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
    assignees(user: any): import(".prisma/client").Prisma.PrismaPromise<{
        role: {
            name: string;
        };
        id: string;
        firstName: string;
        lastName: string;
    }[]>;
    publicFormSettings(user: any): Promise<{
        organizationId: string;
        enabled: boolean;
        canManage: boolean;
    }>;
    togglePublicForm(user: any, dto: TogglePublicFormDto): Promise<{
        organizationId: string;
        enabled: boolean;
        canManage: boolean;
    }>;
    findOne(user: any, id: string): Promise<{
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
    create(user: any, dto: CreateComplaintDto): Promise<{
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
    update(user: any, id: string, dto: UpdateComplaintDto): Promise<{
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
    changeStatus(user: any, id: string, dto: ChangeComplaintStatusDto): Promise<{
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
    assign(user: any, id: string, dto: AssignComplaintDto): Promise<{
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
    comment(user: any, id: string, dto: ComplaintCommentDto): Promise<{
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
    remove(user: any, id: string): Promise<void>;
}
