import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { ComplaintsController } from './complaints.controller';
import { PublicComplaintsController } from './public-complaints.controller';
import { ComplaintsService } from './complaints.service';

@Module({
  imports: [AuditModule],
  controllers: [ComplaintsController, PublicComplaintsController],
  providers: [ComplaintsService],
})
export class ComplaintsModule {}
