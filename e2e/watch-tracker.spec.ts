import { test, expect } from '@playwright/test';

test('E2E: перевод фильма в «Просмотрено» обновляет статистику в интерфейсе', async ({ page }) => {
  let moviesState = [
    {
      id: 1,
      title: 'Начало',
      rating: 9,
      comment: 'Фильм про сны',
      status: 'planned',
      durationMinutes: 150,
      watchedAt: null,
    },
  ];

  await page.route(/^http:\/\/localhost:3000\/movies/, async (route) => {
    const url = route.request().url();
    const method = route.request().method();

    if (url.endsWith('/movies/stats') && method === 'GET') {
      const watched = moviesState.filter((m) => m.status === 'watched');
      const totalMins = watched.reduce((s, m) => s + m.durationMinutes, 0);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalMovies: moviesState.length,
          plannedCount: moviesState.filter((m) => m.status === 'planned').length,
          watchingCount: moviesState.filter((m) => m.status === 'watching').length,
          watchedCount: watched.length,
          totalWatchedMinutes: totalMins,
          totalWatchedHoursFormatted: `${Math.floor(totalMins / 60)} ч ${totalMins % 60} мин`,
          averageWatchedRating: watched.length ? 9 : 0,
          lastWatchedAt: watched[0]?.watchedAt ?? null,
        }),
      });
      return;
    }

    if (url.endsWith('/movies/1/status') && method === 'PATCH') {
      const body = route.request().postDataJSON() as { status: string };
      moviesState = moviesState.map((m) =>
        m.id === 1
          ? {
              ...m,
              status: body.status,
              watchedAt: body.status === 'watched' ? '2026-12-07T12:00:00.000Z' : null,
            }
          : m,
      );
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(moviesState[0]),
      });
      return;
    }

    if (url.endsWith('/movies') && method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(moviesState),
      });
      return;
    }

    await route.continue();
  });

  await page.goto('/');
  await page.getByRole('link', { name: /избранное/i }).click();

  await expect(page.getByTestId('stat-watched')).toHaveText('0');
  await expect(page.getByTestId('stat-hours')).toHaveText('0 ч 0 мин');

  await page.getByLabel('Статус для Начало').selectOption('watched');

  await expect(page.getByTestId('stat-watched')).toHaveText('1');
  await expect(page.getByTestId('stat-hours')).toHaveText('2 ч 30 мин');
  await expect(page.getByText('Статус фильма «Начало» изменён на «Просмотрено»')).toBeVisible();
});
