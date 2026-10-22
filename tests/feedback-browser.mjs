// Current feedback browser checks. Real HTTP acceptance: node tests/feedback-http.mjs.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const result = spawnSync(process.execPath, ['--test', 'tests/visa-handover-browser.test.mjs', 'tests/feedback-public-browser.test.mjs', 'tests/feedback-internal-browser.test.mjs'], { cwd: root, stdio: 'inherit', env: process.env });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
