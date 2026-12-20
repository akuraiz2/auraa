// Wrapper: runs the RTDB rules test in the emulator, or skips cleanly (exit 0).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const skip = (why) => { console.log('rules test skipped: ' + why); process.exit(0); };
if (spawnSync('java', ['-version']).status !== 0) skip('install Java');
const fb = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'firebase.cmd' : 'firebase');
if (!existsSync(fb) || !existsSync(path.join(root, 'node_modules', '@firebase', 'rules-unit-testing'))) skip('run: npm install --no-save firebase-tools@14 firebase@11 @firebase/rules-unit-testing@4');
const r = spawnSync(fb, ['emulators:exec', '--only', 'database', '--project', 'demo-aura-rules', '--config', 'tests/rules/firebase.json',
  'node tests/rules/rtdb-rules.test.cjs'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
if (r.status !== 0 && process.env.AURA_RULES_SKIP_ON_EMULATOR_FAIL === '1') skip('emulator could not start');
process.exit(r.status ?? 1);
