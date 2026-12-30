import type { RegistrationDto } from '@event-portal/shared';

/** The columns of the API contract, in this order. */
const COLUMNS: { label: string; value: (registration: RegistrationDto) => string | null }[] = [
  { label: 'Registration ID', value: ({ id }) => id },
  { label: 'Full Name', value: ({ fullName }) => fullName },
  { label: 'Email', value: ({ email }) => email },
  { label: 'Phone', value: ({ phone }) => phone },
  { label: 'Organization', value: ({ organization }) => organization },
  { label: 'Designation', value: ({ designation }) => designation },
  { label: 'Status', value: ({ status }) => status },
  { label: 'Registered At', value: ({ registeredAt }) => registeredAt },
  { label: 'Cancelled At', value: ({ cancelledAt }) => cancelledAt },
];

/** Tells Excel that the file is UTF-8. Without it, letters such as é are shown wrong. */
const BYTE_ORDER_MARK = '\uFEFF';

export function toCsv(registrations: RegistrationDto[]): string {
  const rows = [
    COLUMNS.map(({ label }) => label),
    ...registrations.map((registration) =>
      COLUMNS.map(({ value }) => toCell(value(registration) ?? '')),
    ),
  ];
  return BYTE_ORDER_MARK + rows.map((row) => `${row.join(',')}\r\n`).join('');
}

function toCell(text: string): string {
  // A spreadsheet would run these values as formulas.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
