import { APIRequestContext } from '@playwright/test';

export const AUTH_TOKEN = process.env.AUTH_TOKEN || 'mysecrettoken';
export const ENV = process.env.ENVIRONMENT || 'dev';

export const INVALID_TOKEN = 'wrongtoken';
export const NONEXISTENT_EMAIL = 'nonexistent@example.com';
export const INVALID_EMAIL = 'not-an-email';
export const MIN_AGE = 1;
export const MAX_AGE = 150;
export const DEFAULT_NAME = 'Jane Doe';
export const DEFAULT_AGE = 30;

export interface User {
  name: string;
  email: string;
  age: number;
}

export function buildUser(overrides: Partial<User> = {}): User {
  const uid = `${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;
  return {
    name: DEFAULT_NAME,
    email: `jane.doe.${uid}@example.com`,
    age: DEFAULT_AGE,
    ...overrides,
  };
}

export async function createUser(request: APIRequestContext, user: User, env = ENV) {
  return request.post(`/${env}/users`, { data: user });
}

export async function deleteUser(request: APIRequestContext, email: string, env = ENV) {
  return request.delete(`/${env}/users/${email}`, {
    headers: { Authentication: AUTH_TOKEN },
  });
}
