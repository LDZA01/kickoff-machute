import { spawnSync } from 'node:child_process';
const url =
  process.env.LOCAL_DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const parsed = new URL(url);
if (!['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname))
  throw new Error('Demo seeds require a loopback database. Remote seeding is prohibited.');
const result = spawnSync(
  'psql',
  [
    url,
    '-v',
    'ON_ERROR_STOP=1',
    '-c',
    "set kickoff.allow_demo_seed='yes';",
    '-f',
    'supabase/seed.sql',
  ],
  { stdio: 'inherit' },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
