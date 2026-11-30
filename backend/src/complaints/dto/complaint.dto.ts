import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_CHANNELS,
  COMPLAINT_SEVERITIES,
  COMPLAINT_STATUSES,
  COMPLAINT_TYPES,
} from '../complaint-constants';

const TYPES = Object.keys(COMPLAINT_TYPES);
const CATEGORIES = Object.keys(COMPLAINT_CATEGORIES);
const CHANNELS = Object.keys(COMPLAINT_CHANNELS);
const SEVERITIES = Object.keys(COMPLAINT_SEVERITIES);
const STATUSES = Object.keys(COMPLAINT_STATUSES);

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Champ facultatif : une chaîne vide est traitée comme absente. */
const trimOrUndefined = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value;

/** Identité du plaignant (facultative, ignorée si anonyme). */
class ComplainantFields {
  @IsOptional()
  @IsBoolean()
  isAnonymous?: boolean;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(150)
  complainantName?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(30)
  complainantPhone?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsEmail({}, { message: "L'adresse e-mail du plaignant n'est pas valide" })
  @MaxLength(150)
  complainantEmail?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(150)
  complainantLocality?: string;
}

/** Plainte saisie par l'équipe (reçue par téléphone, en personne, en réunion…). */
export class CreateComplaintDto extends ComplainantFields {
  @IsIn(TYPES)
  type: string;

  @IsIn(CATEGORIES)
  category: string;

  @IsIn(CHANNELS)
  channel: string;

  @IsOptional()
  @IsIn(SEVERITIES)
  severity?: string;

  /** Forcé à vrai pour les catégories sensibles. */
  @IsOptional()
  @IsBoolean()
  sensitive?: boolean;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject: string;

  @Transform(trim)
  @IsString()
  @MinLength(10, { message: 'La description doit contenir au moins 10 caractères' })
  @MaxLength(10000)
  description: string;

  @IsOptional()
  @IsString()
  actionPlanId?: string;

  @IsOptional()
  @IsString()
  activityId?: string;

  /** Date de réception si la plainte a été reçue avant d'être saisie. */
  @IsOptional()
  @IsDateString()
  receivedAt?: string;

  @IsOptional()
  @IsString()
  assignedToId?: string;
}

/** Modification des informations (pas du statut, qui a sa propre route). */
export class UpdateComplaintDto extends ComplainantFields {
  @IsOptional()
  @IsIn(TYPES)
  type?: string;

  @IsOptional()
  @IsIn(CATEGORIES)
  category?: string;

  @IsOptional()
  @IsIn(CHANNELS)
  channel?: string;

  @IsOptional()
  @IsIn(SEVERITIES)
  severity?: string;

  @IsOptional()
  @IsBoolean()
  sensitive?: boolean;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  subject?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'La description doit contenir au moins 10 caractères' })
  @MaxLength(10000)
  description?: string;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  actionPlanId?: string | null;

  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  activityId?: string | null;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class ChangeComplaintStatusDto {
  @IsIn(STATUSES)
  status: string;

  /** Réponse au plaignant : obligatoire pour résoudre ou rejeter. */
  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  resolution?: string;

  /** Note interne jointe au changement. */
  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  message?: string;
}

export class AssignComplaintDto {
  /** null pour retirer l'assignation. */
  @ValidateIf((_, v) => v !== null)
  @IsString()
  assignedToId: string | null;
}

export class ComplaintCommentDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message: string;
}

export class ListComplaintsQueryDto {
  @IsOptional()
  @IsIn(STATUSES)
  status?: string;

  /** « open » : reçues ou en traitement. */
  @IsOptional()
  @IsIn(['open'])
  state?: string;

  @IsOptional()
  @IsIn(TYPES)
  type?: string;

  @IsOptional()
  @IsIn(CATEGORIES)
  category?: string;

  @IsOptional()
  @IsIn(SEVERITIES)
  severity?: string;

  @IsOptional()
  @IsIn(['true'])
  overdue?: string;

  @IsOptional()
  @IsIn(['true'])
  mine?: string;

  @IsOptional()
  @IsString()
  actionPlanId?: string;

  @Transform(trimOrUndefined)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

/** Dépôt par le formulaire public (sans compte). */
export class PublicComplaintDto extends ComplainantFields {
  @IsIn(TYPES)
  type: string;

  @IsIn(CATEGORIES)
  category: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: 'Indiquez un objet' })
  @MaxLength(200)
  subject: string;

  @Transform(trim)
  @IsString()
  @MinLength(10, { message: 'Décrivez la situation en au moins 10 caractères' })
  @MaxLength(5000)
  description: string;

  /** Champ piège invisible : rempli seulement par les robots. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

export class TogglePublicFormDto {
  @IsBoolean()
  enabled: boolean;
}
