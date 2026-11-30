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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ComplaintsController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
const subscription_guard_1 = require("../common/guards/subscription.guard");
const write_roles_guard_1 = require("../common/guards/write-roles.guard");
const current_user_decorator_1 = require("../common/decorators/current-user.decorator");
const complaints_service_1 = require("./complaints.service");
const complaint_constants_1 = require("./complaint-constants");
const complaint_dto_1 = require("./dto/complaint.dto");
let ComplaintsController = class ComplaintsController {
    complaints;
    constructor(complaints) {
        this.complaints = complaints;
    }
    list(user, query) {
        return this.complaints.list(user, query);
    }
    stats(user) {
        return this.complaints.stats(user);
    }
    assignees(user) {
        return this.complaints.assignees(user);
    }
    publicFormSettings(user) {
        return this.complaints.publicFormSettings(user);
    }
    togglePublicForm(user, dto) {
        return this.complaints.togglePublicForm(user, dto.enabled);
    }
    findOne(user, id) {
        return this.complaints.findOne(user, id);
    }
    create(user, dto) {
        return this.complaints.create(user, dto);
    }
    update(user, id, dto) {
        return this.complaints.update(user, id, dto);
    }
    changeStatus(user, id, dto) {
        return this.complaints.changeStatus(user, id, dto);
    }
    assign(user, id, dto) {
        return this.complaints.assign(user, id, dto.assignedToId);
    }
    comment(user, id, dto) {
        return this.complaints.comment(user, id, dto.message);
    }
    remove(user, id) {
        return this.complaints.remove(user, id);
    }
};
exports.ComplaintsController = ComplaintsController;
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, complaint_dto_1.ListComplaintsQueryDto]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('stats'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "stats", null);
__decorate([
    (0, common_1.Get)('assignees'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "assignees", null);
__decorate([
    (0, common_1.Get)('public-form'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "publicFormSettings", null);
__decorate([
    (0, common_1.Patch)('public-form'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, complaint_dto_1.TogglePublicFormDto]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "togglePublicForm", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Post)(),
    (0, write_roles_guard_1.WriteRoles)({ roles: complaint_constants_1.COMPLAINT_WRITERS }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, complaint_dto_1.CreateComplaintDto]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "create", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, complaint_dto_1.UpdateComplaintDto]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "update", null);
__decorate([
    (0, common_1.Post)(':id/status'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, complaint_dto_1.ChangeComplaintStatusDto]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "changeStatus", null);
__decorate([
    (0, common_1.Post)(':id/assign'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, complaint_dto_1.AssignComplaintDto]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "assign", null);
__decorate([
    (0, common_1.Post)(':id/comments'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, complaint_dto_1.ComplaintCommentDto]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "comment", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], ComplaintsController.prototype, "remove", null);
exports.ComplaintsController = ComplaintsController = __decorate([
    (0, common_1.Controller)('complaints'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, subscription_guard_1.SubscriptionGuard),
    __metadata("design:paramtypes", [complaints_service_1.ComplaintsService])
], ComplaintsController);
//# sourceMappingURL=complaints.controller.js.map