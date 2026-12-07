import {
  IsString,
  IsNotEmpty,
  IsInt,
  Min,
  Max,
  IsOptional,
  IsIn,
} from 'class-validator';
import { WatchStatus } from '../movie.entity';

export const WATCH_STATUSES: WatchStatus[] = ['planned', 'watching', 'watched'];

export class CreateMovieDto {
  @IsString({ message: 'Название фильма должно быть строкой' })
  @IsNotEmpty({ message: 'Название фильма не может быть пустым' })
  title: string;

  @IsInt({ message: 'Рейтинг должен быть целым числом' })
  @Min(1, { message: 'Рейтинг не может быть меньше 1' })
  @Max(10, { message: 'Рейтинг не может быть больше 10' })
  rating: number;

  @IsString({ message: 'Комментарий должен быть строкой' })
  @IsNotEmpty({ message: 'Комментарий не может быть пустым' })
  comment: string;

  @IsOptional()
  @IsIn(WATCH_STATUSES, {
    message: 'Статус должен быть одним из: planned, watching, watched',
  })
  status?: WatchStatus;

  @IsOptional()
  @IsInt({ message: 'Длительность должна быть целым числом в минутах' })
  @Min(1, { message: 'Длительность не может быть меньше 1 минуты' })
  @Max(600, { message: 'Длительность не может превышать 600 минут' })
  durationMinutes?: number;
}
