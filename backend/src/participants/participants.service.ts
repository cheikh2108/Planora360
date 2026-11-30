import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateParticipantDto } from './dto/create-participant.dto';
import * as Excel from 'exceljs';
import { Readable } from 'stream';

@Injectable()
export class ParticipantsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateParticipantDto, organizationId: string, userId: string) {
    const activity = await this.prisma.activity.findFirst({
      where: { id: dto.activityId, organizationId },
    });

    if (!activity) {
      throw new NotFoundException('Activité non trouvée');
    }

    if (dto.phone) {
      const duplicate = await this.prisma.participant.findFirst({
        where: { activityId: dto.activityId, phone: dto.phone },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException('Un participant avec ce numéro de téléphone est déjà inscrit à cette activité');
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

  async importFromExcel(
    file: Express.Multer.File,
    activityId: string,
    organizationId: string,
    userId: string,
  ) {
    if (!file) {
      throw new BadRequestException('Aucun fichier fourni');
    }

    // Utiliser exceljs (plus sûr que xlsx)
    const workbook = new Excel.Workbook();
    // Créer un stream à partir du buffer pour compatibilité exceljs
    const stream = Readable.from(file.buffer);
    await workbook.xlsx.read(stream);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new BadRequestException('Le fichier Excel est vide');
    }

    // Convertir en JSON (équivalent de sheet_to_json)
    const data: any[] = [];
    const headers: string[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) {
        // Première ligne = headers
        row.eachCell((cell) => {
          headers.push(String(cell.value));
        });
      } else {
        // Lignes suivantes = data
        const rowData: any = {};
        row.eachCell((cell, colNumber) => {
          rowData[headers[colNumber - 1]] = cell.value;
        });
        data.push(rowData);
      }
    });

    if (!data || data.length === 0) {
      throw new BadRequestException('Le fichier Excel est vide');
    }

    const activity = await this.prisma.activity.findFirst({ where: { id: activityId, organizationId } });
    if (!activity) {
      throw new NotFoundException('Activité non trouvée');
    }

    const errors: Array<{ line: number; error: string }> = [];
    const participants: Array<{
      firstName: string;
      lastName: string;
      jobTitle: string | null;
      structure: string | null;
      origin: string | null;
      phone: string | null;
      activityId: string;
      organizationId: string;
      createdBy: string;
    }> = [];

    // En-têtes reconnus sans tenir compte des majuscules, accents ni espaces
    const pick = (row: Record<string, unknown>, ...names: string[]) => {
      const wanted = names.map(normalizeHeader);
      for (const [key, value] of Object.entries(row)) {
        if (wanted.includes(normalizeHeader(key))) return cellText(value);
      }
      return '';
    };

    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      const lineNumber = i + 2;
      const firstName = pick(row, 'Prénom', 'Prenom', 'First name');
      const lastName = pick(row, 'Nom', 'Last name');
      if (!firstName && !lastName && !Object.values(row).some((v) => cellText(v))) continue; // ligne vide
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
      // Lignes ignorées : même téléphone déjà inscrit à l'activité
      skipped: participants.length - created.count,
      errors: [],
    };
  }

  async findByActivity(activityId: string, organizationId: string) {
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

  async remove(id: string, organizationId: string) {
    const participant = await this.prisma.participant.findFirst({
      where: { id, organizationId },
    });

    if (!participant) {
      throw new NotFoundException('Participant non trouvé');
    }

    return this.prisma.participant.delete({
      where: { id },
    });
  }
}

/** En-tête de colonne normalisé : minuscules, sans accents ni espaces superflus. */
function normalizeHeader(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Valeur d'une cellule Excel en texte (texte enrichi, lien, formule, nombre…). */
function cellText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    const v = value as { text?: unknown; richText?: Array<{ text: string }>; result?: unknown; hyperlink?: string };
    if (Array.isArray(v.richText)) return v.richText.map((r) => r.text).join('').trim();
    if (v.text !== undefined) return cellText(v.text);
    if (v.result !== undefined) return cellText(v.result);
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    return '';
  }
  return String(value).trim();
}
