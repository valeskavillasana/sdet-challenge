import { APIRequestContext } from '@playwright/test';

export const AUTH_TOKEN = 'mysecrettoken';
export const ENV = process.env.ENVIRONMENT || 'dev';

export interface User {
  name: string;
  email: string;
  age: number;
}

export function buildUser(overrides: Partial<User> = {}): User {
  const uid = `${Date.now()}.${Math.random().toString(36).slice(2, 7)}`;
  return {
    name: 'Jane Doe',
    email: `jane.doe.${uid}@example.com`,
    age: 30,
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
