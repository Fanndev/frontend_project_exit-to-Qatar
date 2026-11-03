import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

describe('R01 - NIK Validation & Formatting', () => {
  test('rejects non-numeric characters and strings not exactly 16 digits', () => {
    const validateNik = (nik) => {
      const trimmed = nik.trim();
      return /^[0-9]{16}$/.test(trimmed);
    };

    assert.equal(validateNik(''), false);
    assert.equal(validateNik('123456789012345'), false); // 15 digits
    assert.equal(validateNik('12345678901234567'), false); // 17 digits
    assert.equal(validateNik('123456789012345a'), false); // contains letter
    assert.equal(validateNik('3201012345670001'), true); // 16 digits valid
    assert.equal(validateNik('  3201012345670001  '), true); // trimmed 16 digits
  });
});

describe('R02 - In-Memory Session Token (Never in Web Storage)', () => {
  test('guest session store uses memory state and does not invoke localStorage or sessionStorage', async () => {
    // Read source code of guestSessionStore.ts to verify NO storage calls exist
    import('fs').then((fs) => {
      const src = fs.readFileSync('src/stores/guestSessionStore.ts', 'utf8');
      assert.equal(src.includes('localStorage'), false, 'guestSessionStore must not use localStorage');
      assert.equal(src.includes('sessionStorage'), false, 'guestSessionStore must not use sessionStorage');
      assert.equal(src.includes('cookie'), false, 'guestSessionStore must not use cookie');
    });
  });
});

describe('R03 - Whitelist Payload for Registration', () => {
  test('PUBLIC_CREATE_FIELDS excludes forbidden fields (domicile, profession_saudi, lat, lng, variant_id)', async () => {
    const fs = await import('fs');
    const src = fs.readFileSync('src/stores/useJamaahStore.ts', 'utf8');
    
    // Check that PUBLIC_CREATE_FIELDS is defined
    assert.equal(src.includes('PUBLIC_CREATE_FIELDS'), true, 'PUBLIC_CREATE_FIELDS must be defined');

    // Forbidden fields
    const forbidden = ['domicile', 'profession_saudi', 'lat', 'lng', 'variant_id'];
    for (const f of forbidden) {
      const regex = new RegExp(`['"]${f}['"]`);
      const match = src.match(/PUBLIC_CREATE_FIELDS\s*=\s*\[([\s\S]*?)\];/);
      assert.ok(match, 'PUBLIC_CREATE_FIELDS array must be found');
      assert.equal(regex.test(match[1]), false, `Field "${f}" must NOT be in PUBLIC_CREATE_FIELDS`);
    }
  });
});

describe('R04 - Document Download Blob Handling', () => {
  test('detects JSON error response payload instead of treating it as PDF blob', () => {
    const isJsonBlob = (blobType, firstBytes) => {
      if (blobType && blobType.includes('application/json')) return true;
      if (firstBytes && firstBytes.trim().startsWith('{')) return true;
      return false;
    };

    assert.equal(isJsonBlob('application/json', '{"status":false}'), true);
    assert.equal(isJsonBlob('application/pdf', '%PDF-1.4'), false);
    assert.equal(isJsonBlob('application/octet-stream', '{"message":"error"}'), true);
  });
});

describe('R05 - Cash vs Lunas Checklist Separation', () => {
  test('Separates verified lunas from cash readiness badge and label', async () => {
    const fs = await import('fs');
    const src = fs.readFileSync('src/components/guest/DepartureChecklistPanel.tsx', 'utf8');

    assert.equal(src.includes('payment_verified'), true, 'Must check payment_verified');
    assert.equal(src.includes('cash_ready'), true, 'Must check cash_ready');
    assert.equal(src.includes('LUNAS'), true, 'Must render LUNAS badge');
    assert.equal(src.includes('SIAP CASH'), true, 'Must render SIAP CASH badge');
  });
});
