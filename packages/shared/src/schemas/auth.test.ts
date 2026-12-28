import { describe, expect, it } from 'vitest';
import { emailSchema, loginSchema, newPasswordSchema, signupSchema } from './auth';

describe('emailSchema', () => {
  it('trims and converts to lower case', () => {
    expect(emailSchema.parse('  Asha@Example.COM ')).toBe('asha@example.com');
  });

  it.each(['', 'asha', 'asha@', '@example.com', 'a b@example.com', `${'a'.repeat(250)}@test.com`])(
    'refuses "%s"',
    (email) => {
      expect(emailSchema.safeParse(email).success).toBe(false);
    },
  );
});

describe('newPasswordSchema', () => {
  it.each(['abcdefg1', `${'a'.repeat(71)}1`])('accepts %s', (password) => {
    expect(newPasswordSchema.safeParse(password).success).toBe(true);
  });

  it.each([
    ['7 characters', 'abcdef1'],
    ['73 characters', `${'a'.repeat(72)}1`],
    ['no digit', 'abcdefgh'],
    ['no letter', '12345678'],
  ])('refuses a password with %s', (_reason, password) => {
    expect(newPasswordSchema.safeParse(password).success).toBe(false);
  });
});

describe('signupSchema and loginSchema', () => {
  const signup = {
    name: 'Asha',
    email: 'asha@example.com',
    password: 'abcdefg1',
    role: 'PARTICIPANT',
  };

  it('needs a valid role, but no phone, organization or designation', () => {
    expect(signupSchema.safeParse(signup).success).toBe(true);
    expect(signupSchema.safeParse({ ...signup, role: 'ADMIN' }).success).toBe(false);
    expect(signupSchema.safeParse({ ...signup, phone: '123' }).success).toBe(false);
  });

  it('only needs a password to be present at login', () => {
    const { email } = signup;
    expect(loginSchema.safeParse({ email, password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email, password: '' }).success).toBe(false);
  });
});
