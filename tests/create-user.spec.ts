import { test, expect } from '@playwright/test';
import {
  ENV,
  MIN_AGE, MAX_AGE,
  INVALID_EMAIL,
  buildUser, createUser, deleteUser,
} from './helpers';

test.describe(`POST /${ENV}/users — Create User`, () => {
  test('201 — creates a user with valid payload', async ({ request }) => {
    const user = buildUser();
    const response = await createUser(request, user);

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.name).toBe(user.name);
    expect(body.email).toBe(user.email);
    expect(body.age).toBe(user.age);

    await deleteUser(request, user.email);
  });

  test('201 — creates a user with minimum age', async ({ request }) => {
    const user = buildUser({ age: MIN_AGE });
    const response = await createUser(request, user);
    expect(response.status()).toBe(201);
    await deleteUser(request, user.email);
  });

  test('201 — creates a user with maximum age', async ({ request }) => {
    const user = buildUser({ age: MAX_AGE });
    const response = await createUser(request, user);
    expect(response.status()).toBe(201);
    await deleteUser(request, user.email);
  });

  test('400 — missing name field', async ({ request }) => {
    const user = buildUser();
    const response = await request.post(`/${ENV}/users`, {
      data: { email: user.email, age: user.age },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — missing email field', async ({ request }) => {
    const user = buildUser();
    const response = await request.post(`/${ENV}/users`, {
      data: { name: user.name, age: user.age },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — missing age field', async ({ request }) => {
    const user = buildUser();
    const response = await request.post(`/${ENV}/users`, {
      data: { name: user.name, email: user.email },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — empty request body', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, { data: {} });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — age below minimum', async ({ request }) => {
    const user = buildUser({ age: MIN_AGE - 1 });
    const response = await createUser(request, user);
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — age above maximum', async ({ request }) => {
    const user = buildUser({ age: MAX_AGE + 1 });
    const response = await createUser(request, user);
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — age as string instead of integer', async ({ request }) => {
    const user = buildUser();
    const response = await request.post(`/${ENV}/users`, {
      data: { ...user, age: 'thirty' },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — invalid email format', async ({ request }) => {
    const user = buildUser({ email: INVALID_EMAIL });
    const response = await createUser(request, user);
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('409 — duplicate email returns conflict', async ({ request }) => {
    const user = buildUser();
    await createUser(request, user);

    const duplicate = await createUser(request, user);
    expect(duplicate.status()).toBe(409);
    const body = await duplicate.json();
    expect(body).toHaveProperty('error');

    await deleteUser(request, user.email);
  });
});
