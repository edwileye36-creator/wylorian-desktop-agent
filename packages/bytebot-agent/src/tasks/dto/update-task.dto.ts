import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TaskPriority, TaskStatus } from '@prisma/client';

export class UpdateTaskDto {
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @IsOptional()
  @IsEnum(TaskPriority)
  priority?: TaskPriority;

  @IsOptional()
  @IsString()
  error?: string;

  @IsOptional()
  queuedAt?: Date;

  @IsOptional()
  executedAt?: Date;

  @IsOptional()
  completedAt?: Date;
}
