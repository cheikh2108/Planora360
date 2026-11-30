declare class ComplainantFields {
    isAnonymous?: boolean;
    complainantName?: string;
    complainantPhone?: string;
    complainantEmail?: string;
    complainantLocality?: string;
}
export declare class CreateComplaintDto extends ComplainantFields {
    type: string;
    category: string;
    channel: string;
    severity?: string;
    sensitive?: boolean;
    subject: string;
    description: string;
    actionPlanId?: string;
    activityId?: string;
    receivedAt?: string;
    assignedToId?: string;
}
export declare class UpdateComplaintDto extends ComplainantFields {
    type?: string;
    category?: string;
    channel?: string;
    severity?: string;
    sensitive?: boolean;
    subject?: string;
    description?: string;
    actionPlanId?: string | null;
    activityId?: string | null;
    dueDate?: string;
}
export declare class ChangeComplaintStatusDto {
    status: string;
    resolution?: string;
    message?: string;
}
export declare class AssignComplaintDto {
    assignedToId: string | null;
}
export declare class ComplaintCommentDto {
    message: string;
}
export declare class ListComplaintsQueryDto {
    status?: string;
    state?: string;
    type?: string;
    category?: string;
    severity?: string;
    overdue?: string;
    mine?: string;
    actionPlanId?: string;
    search?: string;
    page?: number;
    limit?: number;
}
export declare class PublicComplaintDto extends ComplainantFields {
    type: string;
    category: string;
    subject: string;
    description: string;
    website?: string;
}
export declare class TogglePublicFormDto {
    enabled: boolean;
}
export {};
