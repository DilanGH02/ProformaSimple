import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CambiarPlanDto {
  @IsIn(['GRATIS', 'PRO'], { message: 'El plan debe ser GRATIS o PRO.' })
  plan: 'GRATIS' | 'PRO';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  referenciaPago?: string;
}
