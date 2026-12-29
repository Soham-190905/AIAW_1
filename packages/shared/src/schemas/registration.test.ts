import { describe, expect, it } from 'vitest';
import {
  personalRegistrationSchema,
  professionalRegistrationSchema,
  registrationSchema,
  reviewRegistrationSchema,
} from './registration';

const personal = {
  fullName: 'Asha Rao',
  email: 'asha@example.com',
  phone: '+1234567890',
};

const professional = {
  organization: 'Example University',
  designation: 'Student',
};

const review = {
  consentAccepted: true,
};

describe('personalRegistrationSchema', () => {
  it('accepts valid personal values', () => {
    expect(personalRegistrationSchema.parse(personal)).toEqual(personal);
  });

  it.each([
    ['fullName', 'A'],
    ['email', 'not-an-email'],
    ['phone', '123'],
  ])('refuses an invalid %s', (field, value) => {
    const result = personalRegistrationSchema.safeParse({
      ...personal,
      [field]: value,
    });
    expect(result.success).toBe(false);
  });

  it('trims, lowercases and validates personal values', () => {
    expect(
      personalRegistrationSchema.parse({
        fullName: '  Asha Rao  ',
        email: '  ASHA@Example.COM ',
        phone: ' +1234567890 ',
      }),
    ).toEqual(personal);
  });
});

describe('professionalRegistrationSchema', () => {
  it('accepts valid professional values', () => {
    expect(professionalRegistrationSchema.parse(professional)).toEqual(professional);
  });

  it.each([
    ['organization', 'A'],
    ['designation', 'A'],
  ])('refuses an invalid %s', (field, value) => {
    expect(
      professionalRegistrationSchema.safeParse({
        ...professional,
        [field]: value,
      }).success,
    ).toBe(false);
  });
});

describe('reviewRegistrationSchema', () => {
  it('accepts consent', () => {
    expect(reviewRegistrationSchema.parse(review)).toEqual(review);
  });

  it.each([false, undefined, null, 'true'])('refuses consent value %o', (consentAccepted) => {
    expect(reviewRegistrationSchema.safeParse({ consentAccepted }).success).toBe(false);
  });
});

describe('registrationSchema', () => {
  const apiRegistration = {
    fullName: personal.fullName,
    phone: personal.phone,
    ...professional,
    ...review,
  };

  it('accepts a valid API registration', () => {
    expect(registrationSchema.parse(apiRegistration)).toEqual(apiRegistration);
  });

  it.each([
    ['fullName', 'A'],
    ['phone', '123'],
    ['organization', 'A'],
    ['designation', 'A'],
    ['consentAccepted', false],
  ])('refuses an invalid %s', (field, value) => {
    expect(
      registrationSchema.safeParse({
        ...apiRegistration,
        [field]: value,
      }).success,
    ).toBe(false);
  });

  it('does not accept an email in the API request body', () => {
    expect(
      registrationSchema.safeParse({
        ...apiRegistration,
        email: personal.email,
      }).success,
    ).toBe(false);
  });
});
