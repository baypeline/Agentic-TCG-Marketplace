import { spawnSync } from 'node:child_process';
import { createPrismaClient } from '../packages/db/src/index.ts';

// 기존 DB는 보존하고, 이동한 PC에서 누락된 마루 DB만 생성한다.
const url = new URL(process.env.DATABASE_URL);
const database = decodeURIComponent(url.pathname.slice(1));
if (process.env.PAYMENT_CHAIN !== 'maroo' || database !== `${process.env.POSTGRES_DB}_maroo`) {
  throw new Error('마루 데모 배포에는 POSTGRES_DB + _maroo 이름의 별도 DB가 필요합니다.');
}
url.pathname = '/postgres';
const admin = createPrismaClient(url.toString());
try {
  const existing = await admin.$queryRaw`SELECT datname FROM pg_database WHERE datname = ${database}`;
  if (existing.length === 0) {
    await admin.$executeRawUnsafe(`CREATE DATABASE "${database.replaceAll('"', '""')}"`);
    console.log('마루 데모용 DB를 생성했습니다.');
  }
} catch {
  console.error('마루 DB 준비 실패. PostgreSQL 계정과 기존 볼륨의 설정을 확인하세요.');
  process.exitCode = 1;
} finally {
  await admin.$disconnect();
}
if (!process.exitCode) {
  for (const script of ['db:migrate', 'db:seed:collected', 'demo:seed', 'db:check']) {
    const result = spawnSync('pnpm', ['--filter', '@tcg/db', script], { cwd: '/app', stdio: 'inherit' });
    if (result.status !== 0) {
      process.exitCode = result.status ?? 1;
      break;
    }
  }
}
