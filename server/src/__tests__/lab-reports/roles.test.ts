/**
 * Who is a teacher is decided on the server, from `LAB_REPORTS_TEACHERS`. Anyone else is a
 * student, and so is everyone while the list is empty.
 */
import { afterEach, describe, expect, it } from 'vitest';

import { isTeacher } from '../../lab-reports/roles.js';

const ENV = { ...process.env };
afterEach(() => {
  process.env = { ...ENV };
});

const user = (claims: { oid?: string; preferredUsername?: string }) => ({
  name: 'Prófa Prófsdóttir',
  ...claims,
});

describe('isTeacher', () => {
  it('knows a teacher by sign-in name, whatever its case', () => {
    process.env.LAB_REPORTS_TEACHERS = 'kennari@kvenno.is, Annar.Kennari@kvenno.is';
    expect(isTeacher(user({ preferredUsername: 'Kennari@Kvenno.is' }))).toBe(true);
    expect(isTeacher(user({ preferredUsername: 'annar.kennari@kvenno.is' }))).toBe(true);
    expect(isTeacher(user({ preferredUsername: 'nemandi@kvenno.is' }))).toBe(false);
  });

  it('knows a teacher by the object id of the account', () => {
    process.env.LAB_REPORTS_TEACHERS = '11111111-AAAA-4000-8000-000000000001';
    expect(isTeacher(user({ oid: '11111111-aaaa-4000-8000-000000000001' }))).toBe(true);
    expect(isTeacher(user({ oid: '11111111-aaaa-4000-8000-000000000002' }))).toBe(false);
  });

  it('reads a list split by commas, spaces, semicolons or lines', () => {
    process.env.LAB_REPORTS_TEACHERS = 'a@kvenno.is;b@kvenno.is\n c@kvenno.is,,d@kvenno.is';
    for (const name of ['a', 'b', 'c', 'd']) {
      expect(isTeacher(user({ preferredUsername: `${name}@kvenno.is` }))).toBe(true);
    }
  });

  it('does not take a sign-in name for an object id, or the other way round', () => {
    process.env.LAB_REPORTS_TEACHERS = 'kennari@kvenno.is';
    expect(isTeacher(user({ oid: 'kennari@kvenno.is' }))).toBe(false);
    process.env.LAB_REPORTS_TEACHERS = '11111111-aaaa-4000-8000-000000000001';
    expect(isTeacher(user({ preferredUsername: '11111111-aaaa-4000-8000-000000000001' }))).toBe(
      false
    );
  });

  it('takes everyone for a student while the list is empty or unset', () => {
    delete process.env.LAB_REPORTS_TEACHERS;
    expect(isTeacher(user({ preferredUsername: 'kennari@kvenno.is', oid: 'x' }))).toBe(false);
    process.env.LAB_REPORTS_TEACHERS = '  ,  ';
    expect(isTeacher(user({ preferredUsername: '', oid: '' }))).toBe(false);
    expect(isTeacher(user({}))).toBe(false);
  });

  it('with sign-in switched off, shows the teacher view only where asked for and never in production', () => {
    delete process.env.LAB_REPORTS_DEV_ROLE;
    delete process.env.NODE_ENV;
    expect(isTeacher(undefined)).toBe(false);
    process.env.LAB_REPORTS_DEV_ROLE = 'teacher';
    expect(isTeacher(undefined)).toBe(true);
    process.env.NODE_ENV = 'production';
    expect(isTeacher(undefined)).toBe(false);
  });
});
