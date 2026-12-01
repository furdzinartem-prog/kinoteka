import { IsString, IsNotEmpty, IsInt, Min, Max, IsOptional } from 'class-validator';

export class UpdateMovieDto {
  @IsOptional()
  @IsString({ message: 'Название фильма должно быть строкой' })
  @IsNotEmpty({ message: 'Название фильма не может быть пустым' })
  title?: string;

  @IsOptional()
  @IsInt({ message: 'Рейтинг должен быть целым числом' })
  @Min(1, { message: 'Рейтинг не может быть меньше 1' })
  @Max(10, { message: 'Рейтинг не может быть больше 10' })
  rating?: number;

  @IsOptional()
  @IsString({ message: 'Комментарий должен быть строкой' })
  @IsNotEmpty({ message: 'Комментарий не может быть пустым' })
  comment?: string;
}
