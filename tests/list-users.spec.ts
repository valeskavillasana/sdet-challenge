import { test, expect } from '@playwright/test';
import { ENV, buildUser, createUser, deleteUser } from './helpers';

test.describe(`GET /${ENV}/users — List Users`, () => {
  test('returns 200 with a JSON array', async ({ request }) => {
    const response = await request.get(`/${ENV}/users`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body)).toBe(true);
  });

  test('includes a newly created user in the list', async ({ request }) => {
    const user = buildUser();
    const created = await createUser(request, user);
    expect(created.status()).toBe(201);

    const response = await request.get(`/${ENV}/users`);
    expect(response.status()).toBe(200);
    const users = await response.json();
    const found = users.find((u: { email: string }) => u.email === user.email);
    expect(found).toBeDefined();
    expect(found.name).toBe(user.name);
    expect(found.age).toBe(user.age);

    await deleteUser(request, user.email);
  });

  test('does not include a deleted user in the list', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);
    await deleteUser(request, user.email);

    const response = await request.get(`/${ENV}/users`);
    const users = await response.json();
    const found = users.find((u: { email: string }) => u.email === user.email);
    expect(found).toBeUndefined();
  });
});
