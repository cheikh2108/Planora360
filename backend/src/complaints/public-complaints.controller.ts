import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ComplaintsService } from './complaints.service';
import { PublicComplaintDto } from './dto/complaint.dto';

/**
 * Formulaire public de dépôt et de suivi des plaintes (sans compte), pour les bénéficiaires.
 * Disponible seulement si l'organisation l'a activé ; limité en fréquence ; champ piège anti-robot.
 */
@Controller('public/complaints')
export class PublicComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  /** Suivi par numéro (déclaré avant « :organizationId »). */
  @Get('suivi/:reference')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  track(@Param('reference') reference: string) {
    return this.complaints.track(reference);
  }

  @Get(':organizationId')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  form(@Param('organizationId') organizationId: string) {
    return this.complaints.publicForm(organizationId);
  }

  @Post(':organizationId')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  submit(@Param('organizationId') organizationId: string, @Body() dto: PublicComplaintDto) {
    return this.complaints.submitPublic(organizationId, dto);
  }
}
