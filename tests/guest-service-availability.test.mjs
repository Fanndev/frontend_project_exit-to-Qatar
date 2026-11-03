import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../src/utils/guestServiceAvailability.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { guestBookableVariants, isGuestPackageBookable } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('main reactivation payload is not bookable even when has_visa_only and is_open are true', () => {
  assert.equal(isGuestPackageBookable({ has_visa_only: true, is_open: true, variants: [{ id: 13, variant_type: 'reactivation_visa', is_active: true }] }), false);
});
test('upcoming, inactive and unsupported variants are removed while main-supported variants remain', () => {
  const variants = ['full_package', 'plane_bus', 'visa_only', 'reactivation_visa', 'la_group', 'unknown'].map((variant_type, id) => ({ id, variant_type, is_active: true }));
  variants.push({ id: 99, variant_type: 'visa_only', is_active: false });
  assert.deepEqual(guestBookableVariants(variants).map(v => v.id), [0, 1, 2]);
  assert.equal(isGuestPackageBookable({ variants }), true);
});
test('legacy packages without variants retain main behavior; explicit upcoming package kinds are blocked', () => {
  assert.equal(isGuestPackageBookable({}), true);
  assert.equal(isGuestPackageBookable({ variants: [] }), true);
  assert.equal(isGuestPackageBookable({ package_type: 'reactivation_visa' }), false);
  assert.equal(isGuestPackageBookable({ variants: [{ variant_type: 'visa_only', is_active: false }] }), false);
});
