"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ParticipantsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../common/prisma/prisma.service");
const Excel = __importStar(require("exceljs"));
const stream_1 = require("stream");
let ParticipantsService = class ParticipantsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto, organizationId, userId) {
        const activity = await this.prisma.activity.findFirst({
            where: { id: dto.activityId, organizationId },
        });
        if (!activity) {
            throw new common_1.NotFoundException('Activité non trouvée');
        }
        if (dto.phone) {
            const duplicate = await this.prisma.participant.findFirst({
                where: { activityId: dto.activityId, phone: dto.phone },
                select: { id: true },
            });
            if (duplicate) {
                throw new common_1.ConflictException('Un participant avec ce numéro de téléphone est déjà inscrit à cette activité');
            }
        }
        return this.prisma.participant.create({
            data: {
                firstName: dto.firstName,
                lastName: dto.lastName,
                jobTitle: dto.jobTitle ?? null,
                structure: dto.structure ?? null,
                origin: dto.origin ?? null,
                phone: dto.phone ?? null,
                activityId: dto.activityId,
                organizationId,
                createdBy: userId,
            },
        });
    }
    async importFromExcel(file, activityId, organizationId, userId) {
        if (!file) {
            throw new common_1.BadRequestException('Aucun fichier fourni');
        }
        const workbook = new Excel.Workbook();
        const stream = stream_1.Readable.from(file.buffer);
        await workbook.xlsx.read(stream);
        const worksheet = workbook.worksheets[0];
        if (!worksheet) {
            throw new common_1.BadRequestException('Le fichier Excel est vide');
        }
        const data = [];
        const headers = [];
        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) {
                row.eachCell((cell) => {
                    headers.push(String(cell.value));
                });
            }
            else {
                const rowData = {};
                row.eachCell((cell, colNumber) => {
                    rowData[headers[colNumber - 1]] = cell.value;
                });
                data.push(rowData);
            }
        });
        if (!data || data.length === 0) {
            throw new common_1.BadRequestException('Le fichier Excel est vide');
        }
        const activity = await this.prisma.activity.findFirst({ where: { id: activityId, organizationId } });
        if (!activity) {
            throw new common_1.NotFoundException('Activité non trouvée');
        }
        const errors = [];
        const participants = [];
        const pick = (row, ...names) => {
            const wanted = names.map(normalizeHeader);
            for (const [key, value] of Object.entries(row)) {
                if (wanted.includes(normalizeHeader(key)))
                    return cellText(value);
            }
            return '';
        };
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            const lineNumber = i + 2;
            const firstName = pick(row, 'Prénom', 'Prenom', 'First name');
            const lastName = pick(row, 'Nom', 'Last name');
            if (!firstName && !lastName && !Object.values(row).some((v) => cellText(v)))
                continue;
            if (!firstName || !lastName) {
                errors.push({ line: lineNumber, error: 'Prénom et Nom sont obligatoires' });
                continue;
            }
            participants.push({
                firstName: firstName.slice(0, 100),
                lastName: lastName.slice(0, 100),
                jobTitle: pick(row, 'Fonction', 'Poste').slice(0, 150) || null,
                structure: pick(row, 'Structure', 'Organisation', 'Institution').slice(0, 200) || null,
                origin: pick(row, 'Lieu de provenance', 'Provenance', 'Localité', 'Lieu').slice(0, 150) || null,
                phone: pick(row, 'Téléphone', 'Telephone', 'Tél', 'Tel').slice(0, 30) || null,
                activityId,
                organizationId,
                createdBy: userId,
            });
        }
        if (errors.length > 0) {
            return {
                success: false,
                errors,
                imported: 0,
                total: data.length,
            };
        }
        const created = await this.prisma.participant.createMany({
            data: participants,
            skipDuplicates: true,
        });
        return {
            success: true,
            imported: created.count,
            total: participants.length,
            skipped: participants.length - created.count,
            errors: [],
        };
    }
    async findByActivity(activityId, organizationId) {
        return this.prisma.participant.findMany({
            where: {
                activityId,
                organizationId,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    }
    async remove(id, organizationId) {
        const participant = await this.prisma.participant.findFirst({
            where: { id, organizationId },
        });
        if (!participant) {
            throw new common_1.NotFoundException('Participant non trouvé');
        }
        return this.prisma.participant.delete({
            where: { id },
        });
    }
};
exports.ParticipantsService = ParticipantsService;
exports.ParticipantsService = ParticipantsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ParticipantsService);
function normalizeHeader(value) {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
function cellText(value) {
    if (value === null || value === undefined)
        return '';
    if (typeof value === 'object') {
        const v = value;
        if (Array.isArray(v.richText))
            return v.richText.map((r) => r.text).join('').trim();
        if (v.text !== undefined)
            return cellText(v.text);
        if (v.result !== undefined)
            return cellText(v.result);
        if (value instanceof Date)
            return value.toISOString().slice(0, 10);
        return '';
    }
    return String(value).trim();
}
//# sourceMappingURL=participants.service.js.map