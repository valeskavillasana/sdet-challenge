import { test, expect } from '@playwright/test';
import { AUTH_TOKEN, INVALID_TOKEN, NONEXISTENT_EMAIL, ENV, buildUser, createUser, deleteUser } from './helpers';

test.describe(`DELETE /${ENV}/users/:email — Delete User`, () => {
  test('204 — deletes existing user with valid auth token', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await deleteUser(request, user.email);
    expect(response.status()).toBe(204);
  });

  test('204 — deleted user is no longer retrievable', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);
    await deleteUser(request, user.email);

    const lookup = await request.get(`/${ENV}/users/${user.email}`);
    expect(lookup.status()).toBe(404);
  });

  test('401 — missing Authentication header', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.delete(`/${ENV}/users/${user.email}`);
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body).toHaveProperty('error');

    await deleteUser(request, user.email);
  });

  test('401 — wrong Authentication token', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.delete(`/${ENV}/users/${user.email}`, {
      headers: { Authentication: INVALID_TOKEN },
    });
    expect(response.status()).toBe(401);
    const body = await response.json();
    expect(body).toHaveProperty('error');

    await deleteUser(request, user.email);
  });

  test('401 — empty Authentication token', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.delete(`/${ENV}/users/${user.email}`, {
      headers: { Authentication: '' },
    });
    expect(response.status()).toBe(401);

    await deleteUser(request, user.email);
  });

  test('404 — deleting non-existent user returns 404', async ({ request }) => {
    const response = await request.delete(`/${ENV}/users/${NONEXISTENT_EMAIL}`, {
      headers: { Authentication: AUTH_TOKEN },
    });
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });
});
