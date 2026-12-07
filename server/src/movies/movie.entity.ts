import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

export type WatchStatus = 'planned' | 'watching' | 'watched';

@Entity('movies')
export class Movie {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  title: string;

  @Column({ type: 'int', default: 8 })
  rating: number;

  @Column({ default: '' })
  comment: string;

  @Column({ type: 'varchar', default: 'planned' })
  status: WatchStatus;

  @Column({ type: 'int', default: 120 })
  durationMinutes: number;

  @Column({ type: 'varchar', nullable: true, default: null })
  watchedAt: string | null;
}
