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
Object.defineProperty(exports, "__esModule", { value: true });
exports.TogglePublicFormDto = exports.PublicComplaintDto = exports.ListComplaintsQueryDto = exports.ComplaintCommentDto = exports.AssignComplaintDto = exports.ChangeComplaintStatusDto = exports.UpdateComplaintDto = exports.CreateComplaintDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const complaint_constants_1 = require("../complaint-constants");
const TYPES = Object.keys(complaint_constants_1.COMPLAINT_TYPES);
const CATEGORIES = Object.keys(complaint_constants_1.COMPLAINT_CATEGORIES);
const CHANNELS = Object.keys(complaint_constants_1.COMPLAINT_CHANNELS);
const SEVERITIES = Object.keys(complaint_constants_1.COMPLAINT_SEVERITIES);
const STATUSES = Object.keys(complaint_constants_1.COMPLAINT_STATUSES);
const trim = ({ value }) => (typeof value === 'string' ? value.trim() : value);
const trimOrUndefined = ({ value }) => typeof value === 'string' ? value.trim() || undefined : value;
class ComplainantFields {
    isAnonymous;
    complainantName;
    complainantPhone;
    complainantEmail;
    complainantLocality;
}
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ComplainantFields.prototype, "isAnonymous", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimOrUndefined),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], ComplainantFields.prototype, "complainantName", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimOrUndefined),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(30),
    __metadata("design:type", String)
], ComplainantFields.prototype, "complainantPhone", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimOrUndefined),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)({}, { message: "L'adresse e-mail du plaignant n'est pas valide" }),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], ComplainantFields.prototype, "complainantEmail", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimOrUndefined),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(150),
    __metadata("design:type", String)
], ComplainantFields.prototype, "complainantLocality", void 0);
class CreateComplaintDto extends ComplainantFields {
    type;
    category;
    channel;
    severity;
    sensitive;
    subject;
    description;
    actionPlanId;
    activityId;
    receivedAt;
    assignedToId;
}
exports.CreateComplaintDto = CreateComplaintDto;
__decorate([
    (0, class_validator_1.IsIn)(TYPES),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsIn)(CATEGORIES),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "category", void 0);
__decorate([
    (0, class_validator_1.IsIn)(CHANNELS),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "channel", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(SEVERITIES),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "severity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateComplaintDto.prototype, "sensitive", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "subject", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(10, { message: 'La description doit contenir au moins 10 caractères' }),
    (0, class_validator_1.MaxLength)(10000),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "actionPlanId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "activityId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "receivedAt", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateComplaintDto.prototype, "assignedToId", void 0);
class UpdateComplaintDto extends ComplainantFields {
    type;
    category;
    channel;
    severity;
    sensitive;
    subject;
    description;
    actionPlanId;
    activityId;
    dueDate;
}
exports.UpdateComplaintDto = UpdateComplaintDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(TYPES),
    __metadata("design:type", String)
], UpdateComplaintDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(CATEGORIES),
    __metadata("design:type", String)
], UpdateComplaintDto.prototype, "category", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(CHANNELS),
    __metadata("design:type", String)
], UpdateComplaintDto.prototype, "channel", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(SEVERITIES),
    __metadata("design:type", String)
], UpdateComplaintDto.prototype, "severity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateComplaintDto.prototype, "sensitive", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], UpdateComplaintDto.prototype, "subject", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(10, { message: 'La description doit contenir au moins 10 caractères' }),
    (0, class_validator_1.MaxLength)(10000),
    __metadata("design:type", String)
], UpdateComplaintDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", Object)
], UpdateComplaintDto.prototype, "actionPlanId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", Object)
], UpdateComplaintDto.prototype, "activityId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateComplaintDto.prototype, "dueDate", void 0);
class ChangeComplaintStatusDto {
    status;
    resolution;
    message;
}
exports.ChangeComplaintStatusDto = ChangeComplaintStatusDto;
__decorate([
    (0, class_validator_1.IsIn)(STATUSES),
    __metadata("design:type", String)
], ChangeComplaintStatusDto.prototype, "status", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimOrUndefined),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(5000),
    __metadata("design:type", String)
], ChangeComplaintStatusDto.prototype, "resolution", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimOrUndefined),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(5000),
    __metadata("design:type", String)
], ChangeComplaintStatusDto.prototype, "message", void 0);
class AssignComplaintDto {
    assignedToId;
}
exports.AssignComplaintDto = AssignComplaintDto;
__decorate([
    (0, class_validator_1.ValidateIf)((_, v) => v !== null),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", Object)
], AssignComplaintDto.prototype, "assignedToId", void 0);
class ComplaintCommentDto {
    message;
}
exports.ComplaintCommentDto = ComplaintCommentDto;
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    (0, class_validator_1.MaxLength)(5000),
    __metadata("design:type", String)
], ComplaintCommentDto.prototype, "message", void 0);
class ListComplaintsQueryDto {
    status;
    state;
    type;
    category;
    severity;
    overdue;
    mine;
    actionPlanId;
    search;
    page;
    limit;
}
exports.ListComplaintsQueryDto = ListComplaintsQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(STATUSES),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['open']),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "state", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(TYPES),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(CATEGORIES),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "category", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(SEVERITIES),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "severity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['true']),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "overdue", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['true']),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "mine", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "actionPlanId", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trimOrUndefined),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], ListComplaintsQueryDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], ListComplaintsQueryDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], ListComplaintsQueryDto.prototype, "limit", void 0);
class PublicComplaintDto extends ComplainantFields {
    type;
    category;
    subject;
    description;
    website;
}
exports.PublicComplaintDto = PublicComplaintDto;
__decorate([
    (0, class_validator_1.IsIn)(TYPES),
    __metadata("design:type", String)
], PublicComplaintDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsIn)(CATEGORIES),
    __metadata("design:type", String)
], PublicComplaintDto.prototype, "category", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Indiquez un objet' }),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], PublicComplaintDto.prototype, "subject", void 0);
__decorate([
    (0, class_transformer_1.Transform)(trim),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(10, { message: 'Décrivez la situation en au moins 10 caractères' }),
    (0, class_validator_1.MaxLength)(5000),
    __metadata("design:type", String)
], PublicComplaintDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], PublicComplaintDto.prototype, "website", void 0);
class TogglePublicFormDto {
    enabled;
}
exports.TogglePublicFormDto = TogglePublicFormDto;
__decorate([
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], TogglePublicFormDto.prototype, "enabled", void 0);
//# sourceMappingURL=complaint.dto.js.map