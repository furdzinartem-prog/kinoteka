import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { MoviesService } from './movies.service';
import { Movie } from './movie.entity';

describe('MoviesService (Unit)', () => {
  let service: MoviesService;
  const mockRepository = {
    count: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MoviesService,
        {
          provide: getRepositoryToken(Movie),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<MoviesService>(MoviesService);
  });

  test('calculateStatsFromMovies: корректно агрегирует статусы, часы и средний рейтинг', () => {
    const sample: Movie[] = [
      {
        id: 1,
        title: 'Интерстеллар',
        rating: 10,
        comment: 'Топ',
        status: 'watched',
        durationMinutes: 169,
        watchedAt: '2026-12-01T18:00:00.000Z',
      },
      {
        id: 2,
        title: 'Дюна',
        rating: 8,
        comment: 'Отлично',
        status: 'watched',
        durationMinutes: 155,
        watchedAt: '2026-12-05T20:00:00.000Z',
      },
      {
        id: 3,
        title: 'Начало',
        rating: 9,
        comment: 'В планах',
        status: 'planned',
        durationMinutes: 148,
        watchedAt: null,
      },
    ];

    const stats = service.calculateStatsFromMovies(sample);

    expect(stats.totalMovies).toBe(3);
    expect(stats.watchedCount).toBe(2);
    expect(stats.plannedCount).toBe(1);
    expect(stats.watchingCount).toBe(0);
    expect(stats.totalWatchedMinutes).toBe(324);
    expect(stats.totalWatchedHoursFormatted).toBe('5 ч 24 мин');
    expect(stats.averageWatchedRating).toBe(9);
    expect(stats.lastWatchedAt).toBe('2026-12-05T20:00:00.000Z');
  });

  test('updateStatus: проставляет watchedAt при переходе в watched и сбрасывает при возврате в planned', async () => {
    const movie: Movie = {
      id: 1,
      title: 'Начало',
      rating: 9,
      comment: 'Сон',
      status: 'planned',
      durationMinutes: 148,
      watchedAt: null,
    };

    mockRepository.findOne.mockResolvedValue(movie);
    mockRepository.save.mockImplementation(async (m: Movie) => m);

    const watched = await service.updateStatus(1, 'watched');
    expect(watched.status).toBe('watched');
    expect(watched.watchedAt).not.toBeNull();

    const plannedAgain = await service.updateStatus(1, 'planned');
    expect(plannedAgain.status).toBe('planned');
    expect(plannedAgain.watchedAt).toBeNull();
  });

  test('updateStatus: выбрасывает NotFoundException если фильма нет в БД', async () => {
    mockRepository.findOne.mockResolvedValue(null);
    await expect(service.updateStatus(999, 'watched')).rejects.toThrow(NotFoundException);
  });

  test('getStats: при сбое БД возвращает InternalServerErrorException без технических деталей', async () => {
    service.setSimulateFailure(true);
    await expect(service.getStats()).rejects.toThrow(InternalServerErrorException);
    service.setSimulateFailure(false);
  });
});
