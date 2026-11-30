import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SubscriptionGuard } from '../common/guards/subscription.guard';
import { WriteRoles } from '../common/guards/write-roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ComplaintsService } from './complaints.service';
import { COMPLAINT_WRITERS } from './complaint-constants';
import {
  AssignComplaintDto,
  ChangeComplaintStatusDto,
  ComplaintCommentDto,
  CreateComplaintDto,
  ListComplaintsQueryDto,
  TogglePublicFormDto,
  UpdateComplaintDto,
} from './dto/complaint.dto';

/**
 * Gestion des plaintes (équipe connectée). Lecture : tout membre (hors plaintes sensibles) ;
 * les droits de traitement sont vérifiés dans le service (gestionnaires ou personne assignée).
 */
@Controller('complaints')
@UseGuards(JwtAuthGuard, SubscriptionGuard)
export class ComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Get()
  list(@CurrentUser() user: any, @Query() query: ListComplaintsQueryDto) {
    return this.complaints.list(user, query);
  }

  @Get('stats')
  stats(@CurrentUser() user: any) {
    return this.complaints.stats(user);
  }

  @Get('assignees')
  assignees(@CurrentUser() user: any) {
    return this.complaints.assignees(user);
  }

  @Get('public-form')
  publicFormSettings(@CurrentUser() user: any) {
    return this.complaints.publicFormSettings(user);
  }

  @Patch('public-form')
  togglePublicForm(@CurrentUser() user: any, @Body() dto: TogglePublicFormDto) {
    return this.complaints.togglePublicForm(user, dto.enabled);
  }

  @Get(':id')
  findOne(@CurrentUser() user: any, @Param('id') id: string) {
    return this.complaints.findOne(user, id);
  }

  @Post()
  @WriteRoles({ roles: COMPLAINT_WRITERS })
  create(@CurrentUser() user: any, @Body() dto: CreateComplaintDto) {
    return this.complaints.create(user, dto);
  }

  @Patch(':id')
  update(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: UpdateComplaintDto) {
    return this.complaints.update(user, id, dto);
  }

  @Post(':id/status')
  @HttpCode(HttpStatus.OK)
  changeStatus(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: ChangeComplaintStatusDto) {
    return this.complaints.changeStatus(user, id, dto);
  }

  @Post(':id/assign')
  @HttpCode(HttpStatus.OK)
  assign(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: AssignComplaintDto) {
    return this.complaints.assign(user, id, dto.assignedToId);
  }

  @Post(':id/comments')
  @HttpCode(HttpStatus.OK)
  comment(@CurrentUser() user: any, @Param('id') id: string, @Body() dto: ComplaintCommentDto) {
    return this.complaints.comment(user, id, dto.message);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@CurrentUser() user: any, @Param('id') id: string) {
    return this.complaints.remove(user, id);
  }
}
