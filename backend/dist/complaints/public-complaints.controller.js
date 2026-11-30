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
exports.PublicComplaintsController = void 0;
const common_1 = require("@nestjs/common");
const throttler_1 = require("@nestjs/throttler");
const complaints_service_1 = require("./complaints.service");
const complaint_dto_1 = require("./dto/complaint.dto");
let PublicComplaintsController = class PublicComplaintsController {
    complaints;
    constructor(complaints) {
        this.complaints = complaints;
    }
    track(reference) {
        return this.complaints.track(reference);
    }
    form(organizationId) {
        return this.complaints.publicForm(organizationId);
    }
    submit(organizationId, dto) {
        return this.complaints.submitPublic(organizationId, dto);
    }
};
exports.PublicComplaintsController = PublicComplaintsController;
__decorate([
    (0, common_1.Get)('suivi/:reference'),
    (0, throttler_1.Throttle)({ default: { limit: 20, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('reference')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PublicComplaintsController.prototype, "track", null);
__decorate([
    (0, common_1.Get)(':organizationId'),
    (0, throttler_1.Throttle)({ default: { limit: 30, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('organizationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], PublicComplaintsController.prototype, "form", null);
__decorate([
    (0, common_1.Post)(':organizationId'),
    (0, throttler_1.Throttle)({ default: { limit: 5, ttl: 60000 } }),
    __param(0, (0, common_1.Param)('organizationId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, complaint_dto_1.PublicComplaintDto]),
    __metadata("design:returntype", void 0)
], PublicComplaintsController.prototype, "submit", null);
exports.PublicComplaintsController = PublicComplaintsController = __decorate([
    (0, common_1.Controller)('public/complaints'),
    __metadata("design:paramtypes", [complaints_service_1.ComplaintsService])
], PublicComplaintsController);
//# sourceMappingURL=public-complaints.controller.js.map