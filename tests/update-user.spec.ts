import { test, expect } from '@playwright/test';
import { ENV, buildUser, createUser, deleteUser } from './helpers';

test.describe(`PUT /${ENV}/users/:email — Update User`, () => {
  test('200 — updates name successfully', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const updated = { ...user, name: 'Updated Name' };
    const response = await request.put(`/${ENV}/users/${user.email}`, { data: updated });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.name).toBe('Updated Name');
    expect(body.email).toBe(user.email);

    await deleteUser(request, user.email);
  });

  test('200 — updates age successfully', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const updated = { ...user, age: 99 };
    const response = await request.put(`/${ENV}/users/${user.email}`, { data: updated });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.age).toBe(99);

    await deleteUser(request, user.email);
  });

  test('200 — updates email successfully and old email is gone', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);
    const newEmail = `new.${Date.now()}@example.com`;
    const updated = { ...user, email: newEmail };

    const response = await request.put(`/${ENV}/users/${user.email}`, { data: updated });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.email).toBe(newEmail);

    const oldLookup = await request.get(`/${ENV}/users/${user.email}`);
    expect(oldLookup.status()).toBe(404);

    await deleteUser(request, newEmail);
  });

  test('400 — missing name in update', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.put(`/${ENV}/users/${user.email}`, {
      data: { email: user.email, age: user.age },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');

    await deleteUser(request, user.email);
  });

  test('400 — age below minimum on update', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.put(`/${ENV}/users/${user.email}`, {
      data: { ...user, age: 0 },
    });
    expect(response.status()).toBe(400);

    await deleteUser(request, user.email);
  });

  test('400 — age above maximum on update', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.put(`/${ENV}/users/${user.email}`, {
      data: { ...user, age: 151 },
    });
    expect(response.status()).toBe(400);

    await deleteUser(request, user.email);
  });

  test('400 — invalid email format on update', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.put(`/${ENV}/users/${user.email}`, {
      data: { ...user, email: 'not-an-email' },
    });
    expect(response.status()).toBe(400);

    await deleteUser(request, user.email);
  });

  test('404 — updating non-existent user', async ({ request }) => {
    const response = await request.put(`/${ENV}/users/ghost@example.com`, {
      data: { name: 'Ghost', email: 'ghost@example.com', age: 40 },
    });
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('409 — updating email to one that already exists', async ({ request }) => {
    const userA = buildUser();
    const userB = buildUser();
    await createUser(request, userA);
    await createUser(request, userB);

    const response = await request.put(`/${ENV}/users/${userA.email}`, {
      data: { ...userA, email: userB.email },
    });
    expect(response.status()).toBe(409);

    await deleteUser(request, userA.email);
    await deleteUser(request, userB.email);
  });
});
