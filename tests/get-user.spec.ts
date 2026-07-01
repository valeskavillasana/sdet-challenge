import { test, expect } from '@playwright/test';
import { ENV, NONEXISTENT_EMAIL, buildUser, createUser, deleteUser } from './helpers';

test.describe(`GET /${ENV}/users/:email — Get User`, () => {
  test('200 — returns user that exists', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.get(`/${ENV}/users/${user.email}`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.name).toBe(user.name);
    expect(body.email).toBe(user.email);
    expect(body.age).toBe(user.age);

    await deleteUser(request, user.email);
  });

  test('200 — response matches exact user schema (name, email, age)', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.get(`/${ENV}/users/${user.email}`);
    const body = await response.json();
    expect(Object.keys(body).sort()).toEqual(['age', 'email', 'name'].sort());

    await deleteUser(request, user.email);
  });

  test('404 — user not found', async ({ request }) => {
    const response = await request.get(`/${ENV}/users/${NONEXISTENT_EMAIL}`);
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('404 — deleted user is not retrievable', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);
    await deleteUser(request, user.email);

    const response = await request.get(`/${ENV}/users/${user.email}`);
    expect(response.status()).toBe(404);
  });
});
