import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Movie, WatchStatus } from './movie.entity';
import { CreateMovieDto } from './dto/create-movie.dto';
import { UpdateMovieDto } from './dto/update-movie.dto';

export interface WatchStats {
  totalMovies: number;
  plannedCount: number;
  watchingCount: number;
  watchedCount: number;
  totalWatchedMinutes: number;
  totalWatchedHoursFormatted: string;
  averageWatchedRating: number;
  lastWatchedAt: string | null;
}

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
          status: 'watched',
          durationMinutes: 169,
          watchedAt: '2026-12-01T18:00:00.000Z',
        },
        {
          title: 'Начало',
          rating: 9,
          comment: 'Фильм про сны внутри снов',
          status: 'planned',
          durationMinutes: 148,
          watchedAt: null,
        },
      ]);
    }
  }

  calculateStatsFromMovies(movies: Movie[]): WatchStats {
    const plannedCount = movies.filter((m) => m.status === 'planned').length;
    const watchingCount = movies.filter((m) => m.status === 'watching').length;
    const watchedMovies = movies.filter((m) => m.status === 'watched');
    const watchedCount = watchedMovies.length;

    const totalWatchedMinutes = watchedMovies.reduce(
      (sum, m) => sum + (m.durationMinutes || 0),
      0,
    );
    const hours = Math.floor(totalWatchedMinutes / 60);
    const minutes = totalWatchedMinutes % 60;
    const totalWatchedHoursFormatted = `${hours} ч ${minutes} мин`;

    const averageWatchedRating =
      watchedCount > 0
        ? Number(
            (
              watchedMovies.reduce((sum, m) => sum + m.rating, 0) / watchedCount
            ).toFixed(1),
          )
        : 0;

    const sortedDates = watchedMovies
      .map((m) => m.watchedAt)
      .filter((d): d is string => Boolean(d))
      .sort((a, b) => b.localeCompare(a));

    return {
      totalMovies: movies.length,
      plannedCount,
      watchingCount,
      watchedCount,
      totalWatchedMinutes,
      totalWatchedHoursFormatted,
      averageWatchedRating,
      lastWatchedAt: sortedDates[0] ?? null,
    };
  }

  async getStats(): Promise<WatchStats> {
    try {
      this.checkDbConnection();
      const movies = await this.moviesRepository.find();
      return this.calculateStatsFromMovies(movies);
    } catch {
      throw new InternalServerErrorException(
        'Не удалось рассчитать статистику просмотра из базы данных.',
      );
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
      const status: WatchStatus = dto.status ?? 'planned';
      const movie = this.moviesRepository.create({
        title: dto.title,
        rating: dto.rating,
        comment: dto.comment,
        status,
        durationMinutes: dto.durationMinutes ?? 120,
        watchedAt: status === 'watched' ? new Date().toISOString() : null,
      });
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
      const nextStatus: WatchStatus = dto.status ?? existing.status;
      existing.title = dto.title;
      existing.rating = dto.rating;
      existing.comment = dto.comment;
      existing.status = nextStatus;
      existing.durationMinutes = dto.durationMinutes ?? existing.durationMinutes;
      existing.watchedAt =
        nextStatus === 'watched'
          ? existing.watchedAt ?? new Date().toISOString()
          : null;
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
      if (dto.status !== undefined) {
        existing.watchedAt =
          dto.status === 'watched'
            ? existing.watchedAt ?? new Date().toISOString()
            : null;
      }
      return await this.moviesRepository.save(existing);
    } catch {
      throw new InternalServerErrorException(
        'Не удалось обновить переданные поля фильма в базе данных.',
      );
    }
  }

  async updateStatus(id: number, status: WatchStatus): Promise<Movie> {
    return this.updatePartial(id, { status });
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
