import { IsString, Matches, MaxLength } from 'class-validator';

export class PushDeviceDto {
  @IsString()
  @MaxLength(255)
  @Matches(/^(Expo|Exponent)PushToken\[[A-Za-z0-9_-]+\]$/, {
    message: 'Token de notificação Expo inválido.',
  })
  token!: string;
}
