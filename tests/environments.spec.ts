import { test, expect } from '@playwright/test';
import { buildUser, createUser, deleteUser } from './helpers';

/**
 * Verifies that dev and prod environments are truly isolated from each other.
 * These tests always run against both envs regardless of ENVIRONMENT variable.
 */
test.describe('Environment Isolation — dev vs prod', () => {
  test('user created in dev is not visible in prod', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user, 'dev');

    const prodResponse = await request.get(`/prod/users/${user.email}`);
    expect(prodResponse.status()).toBe(404);

    await deleteUser(request, user.email, 'dev');
  });

  test('user created in prod is not visible in dev', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user, 'prod');

    const devResponse = await request.get(`/dev/users/${user.email}`);
    expect(devResponse.status()).toBe(404);

    await deleteUser(request, user.email, 'prod');
  });

  test('deleting a user in dev does not affect prod', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user, 'dev');
    await createUser(request, user, 'prod');

    await deleteUser(request, user.email, 'dev');

    const prodResponse = await request.get(`/prod/users/${user.email}`);
    expect(prodResponse.status()).toBe(200);

    await deleteUser(request, user.email, 'prod');
  });
});
