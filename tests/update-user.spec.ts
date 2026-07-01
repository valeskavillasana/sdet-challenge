import { test, expect } from '@playwright/test';
import { ENV, NONEXISTENT_EMAIL, INVALID_EMAIL, MIN_AGE, MAX_AGE, buildUser, createUser, deleteUser } from './helpers';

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

    const updated = { ...user, age: MAX_AGE - 1 };
    const response = await request.put(`/${ENV}/users/${user.email}`, { data: updated });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.age).toBe(MAX_AGE - 1);

    await deleteUser(request, user.email);
  });

  test('200 — updates email successfully and old email is gone', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);
    const newUser = buildUser();
    const updated = { ...user, email: newUser.email };

    const response = await request.put(`/${ENV}/users/${user.email}`, { data: updated });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.email).toBe(newUser.email);

    const oldLookup = await request.get(`/${ENV}/users/${user.email}`);
    expect(oldLookup.status()).toBe(404);

    await deleteUser(request, newUser.email);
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
      data: { ...user, age: MIN_AGE - 1 },
    });
    expect(response.status()).toBe(400);

    await deleteUser(request, user.email);
  });

  test('400 — age above maximum on update', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.put(`/${ENV}/users/${user.email}`, {
      data: { ...user, age: MAX_AGE + 1 },
    });
    expect(response.status()).toBe(400);

    await deleteUser(request, user.email);
  });

  test('400 — invalid email format on update', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const response = await request.put(`/${ENV}/users/${user.email}`, {
      data: { ...user, email: INVALID_EMAIL },
    });
    expect(response.status()).toBe(400);

    await deleteUser(request, user.email);
  });

  test('404 — updating non-existent user', async ({ request }) => {
    const user = buildUser({ email: NONEXISTENT_EMAIL });
    const response = await request.put(`/${ENV}/users/${NONEXISTENT_EMAIL}`, {
      data: user,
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
