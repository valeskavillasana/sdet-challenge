import { test, expect } from '@playwright/test';
import { ENV, buildUser, createUser, deleteUser } from './helpers';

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

  test('201 — creates a user with minimum age (1)', async ({ request }) => {
    const user = buildUser({ age: 1 });
    const response = await createUser(request, user);
    expect(response.status()).toBe(201);
    await deleteUser(request, user.email);
  });

  test('201 — creates a user with maximum age (150)', async ({ request }) => {
    const user = buildUser({ age: 150 });
    const response = await createUser(request, user);
    expect(response.status()).toBe(201);
    await deleteUser(request, user.email);
  });

  test('400 — missing name field', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, {
      data: { email: 'test@example.com', age: 25 },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — missing email field', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, {
      data: { name: 'Test User', age: 25 },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — missing age field', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, {
      data: { name: 'Test User', email: 'test@example.com' },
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

  test('400 — age below minimum (0)', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, {
      data: { name: 'Test User', email: 'testage0@example.com', age: 0 },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — age above maximum (151)', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, {
      data: { name: 'Test User', email: 'testage151@example.com', age: 151 },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — age as string instead of integer', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, {
      data: { name: 'Test User', email: 'testagestr@example.com', age: 'thirty' },
    });
    expect(response.status()).toBe(400);
    const body = await response.json();
    expect(body).toHaveProperty('error');
  });

  test('400 — invalid email format', async ({ request }) => {
    const response = await request.post(`/${ENV}/users`, {
      data: { name: 'Test User', email: 'not-an-email', age: 25 },
    });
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
