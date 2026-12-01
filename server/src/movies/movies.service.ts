import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie } from './movie.entity';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';

@Injectable()
export class MoviesService implements OnModuleInit {
  private simulateDbFailure = false;

  constructor(
    @InjectRepository(Movie)
    private readonly moviesRepository: Repository<Movie>,
  ) {}

  setSimulateFailure(enabled: boolean) {
    this.simulateDbFailure = enabled;
    return {
      simulateDbFailure: this.simulateDbFailure,
      message: enabled
        ? 'Режим симуляции сбоя БД включён'
        : 'Режим симуляции сбоя БД выключен',
    };
  }

  private checkDbConnection() {
    if (this.simulateDbFailure) {
      throw new Error('SQLITE_CANTOPEN: unable to open database file (simulated)');
    }
  }

  async onModuleInit() {
    const count = await this.moviesRepository.count();
    if (count === 0) {
      await this.moviesRepository.save([
        {
          title: 'Интерстеллар',
          rating: 10,
          comment: 'Лучшая научная фантастика и саундтрек',
        },
        {
          title: 'Начало',
          rating: 9,
          comment: 'Фильм про сны внутри снов',
        },
      ]);
    }
  }

  async findAll(): Promise<Movie[]> {
    try {
      this.checkDbConnection();
      return await this.moviesRepository.find({ order: { id: 'ASC' } });
    } catch {
      throw new InternalServerErrorException(
        'Не удалось загрузить список фильмов из базы данных. Попробуйте позже.',
      );
    }
  }

  async findOne(id: number): Promise<Movie> {
    let movie: Movie | null;
    try {
      this.checkDbConnection();
      movie = await this.moviesRepository.findOne({ where: { id } });
    } catch {
      throw new InternalServerErrorException(
        'Не удалось получить данные о фильме из базы данных. Попробуйте позже.',
      );
    }

    if (!movie) {
      throw new NotFoundException(`Фильм с id=${id} не найден`);
    }
    return movie;
  }

  async create(dto: CreateMovieDto): Promise<Movie> {
    try {
      this.checkDbConnection();
      const movie = this.moviesRepository.create(dto);
      return await this.moviesRepository.save(movie);
    } catch {
      throw new InternalServerErrorException(
        'Не удалось создать запись о фильме в базе данных. Операция прервана.',
      );
    }
  }

  async replace(id: number, dto: CreateMovieDto): Promise<Movie> {
    const existing = await this.findOne(id);
    try {
      this.checkDbConnection();
      existing.title = dto.title;
      existing.rating = dto.rating;
      existing.comment = dto.comment;
      return await this.moviesRepository.save(existing);
    } catch {
      throw new InternalServerErrorException(
        'Не удалось полностью обновить запись о фильме в базе данных.',
      );
    }
  }

  async updatePartial(id: number, dto: UpdateMovieDto): Promise<Movie> {
    const existing = await this.findOne(id);
    try {
      this.checkDbConnection();
      Object.assign(existing, dto);
      return await this.moviesRepository.save(existing);
    } catch {
      throw new InternalServerErrorException(
        'Не удалось обновить переданные поля фильма в базе данных.',
      );
    }
  }

  async remove(id: number): Promise<{ deleted: boolean; id: number }> {
    const existing = await this.findOne(id);
    try {
      this.checkDbConnection();
      await this.moviesRepository.remove(existing);
      return { deleted: true, id };
    } catch {
      throw new InternalServerErrorException(
        'Не удалось удалить запись о фильме из базы данных.',
      );
    }
  }
}
