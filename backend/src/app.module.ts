import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './common/prisma/prisma.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { AuditModule } from './audit/audit.module';
import { SecurityEventsModule } from './security-events/security-events.module';
import { NotificationsModule } from './notifications/notifications.module';
import { StorageModule } from './storage/storage.module';
import { AuthModule } from './auth/auth.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { UsersModule } from './users/users.module';
import { ActionPlansModule } from './action-plans/action-plans.module';
import { ActivitiesModule } from './activities/activities.module';
import { ChecklistModule } from './checklist/checklist.module';
import { DocumentsModule } from './documents/documents.module';
import { ValidationsModule } from './validations/validations.module';
import { BudgetsModule } from './budgets/budgets.module';
import { DashboardsModule } from './dashboards/dashboards.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { ReportsModule } from './reports/reports.module';
import { RolesModule } from './roles/roles.module';
import { IndicatorsModule } from './indicators/indicators.module';
import { ParticipantsModule } from './participants/participants.module';
import { ComplaintsModule } from './complaints/complaints.module';
import { CapitalizationModule } from './capitalization/capitalization.module';
import { PlanningModule } from './planning/planning.module';
import { RecommendationsModule } from './recommendations/recommendations.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { MaintenanceGuard } from './common/guards/maintenance.guard';
import { CsrfModule } from './common/csrf/csrf.module';
import { CsrfGuard } from './common/guards/csrf.guard';
import { CacheModule } from './common/cache/cache.module';
import { PassationModule } from './passation/passation.module';
import { MessagerieModule } from './messagerie/messagerie.module';
import { ZonesModule } from './zones/zones.module';
import { DexpayModule } from './dexpay/dexpay.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{
      ttl: 60000,  // 60 secondes
      limit: 100,  // 100 requêtes max par minute (augmenté pour dashboard)
    }]),
    PrismaModule,
    CacheModule,
    MaintenanceModule,
    CsrfModule,
    AnalyticsModule,
    AuditModule,
    SecurityEventsModule,
    NotificationsModule,
    DexpayModule,
    StorageModule,
    AuthModule,
    OrganizationsModule,
    UsersModule,
    ActionPlansModule,
    ActivitiesModule,
    ChecklistModule,
    DocumentsModule,
    ValidationsModule,
    BudgetsModule,
    DashboardsModule,
    SchedulerModule,
    ReportsModule,
    RolesModule,
    IndicatorsModule,
    ParticipantsModule,
    ComplaintsModule,
    CapitalizationModule,
    PlanningModule,
    RecommendationsModule,
    PassationModule,
    MessagerieModule,
    ZonesModule,
  ],
  providers: [
    // Ordre d'exécution des guards globaux :
    // 1. MaintenanceGuard - vérifie si le site est en maintenance
    // 2. ThrottlerGuard - rate limiting
    // 3. CsrfGuard - protection CSRF (après throttling, avant/avec auth)
    {
      provide: APP_GUARD,
      useClass: MaintenanceGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
  ],
})
export class AppModule {}
