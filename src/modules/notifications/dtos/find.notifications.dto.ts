import { PaginationDto } from '@/common/pagination/pagination.dto';
import { IsDateString, IsOptional } from 'class-validator';

export class FindNotificationsDto extends PaginationDto {
  @IsOptional()
  @IsDateString(
    { strict: true },
    { message: 'Informe uma data inicial válida no formato ISO 8601.' },
  )
  since?: string;
}
