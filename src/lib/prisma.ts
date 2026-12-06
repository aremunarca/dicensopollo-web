import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '@/generated/prisma/client';
import type { PoolConfig } from 'mariadb';

// Prisma ORM 7 se conecta a MySQL/MariaDB mediante el adaptador del driver `mariadb`.
// En desarrollo se reutiliza una sola instancia entre recargas en caliente.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; prismaClass?: typeof PrismaClient };

function decodeDatabaseUrlPart(value: string, part: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    throw new Error(`DATABASE_URL tiene una codificación URL inválida en ${part}. Codifica sus caracteres reservados (por ejemplo, % como %25).`);
  }
}

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta la variable de entorno DATABASE_URL (revisa el archivo .env).');
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('DATABASE_URL no es una URL válida. Usa el formato mysql://usuario:clave@host:puerto/base.');
  }
  if (parsed.protocol !== 'mysql:' && parsed.protocol !== 'mariadb:') {
    throw new Error('DATABASE_URL debe usar el protocolo mysql:// o mariadb://.');
  }

  const connectionLimit = Number(parsed.searchParams.get('connectionLimit') ?? '5');
  const config: PoolConfig = {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeDatabaseUrlPart(parsed.username, 'el usuario'),
    password: decodeDatabaseUrlPart(parsed.password, 'la contraseña'),
    database: decodeDatabaseUrlPart(parsed.pathname.replace(/^\/+/, ''), 'la base de datos'),
    connectionLimit: Number.isInteger(connectionLimit) && connectionLimit > 0 ? connectionLimit : 5,
  };

  return new PrismaClient({ adapter: new PrismaMariaDb(config) });
}

const cached = globalForPrisma.prismaClass === PrismaClient ? globalForPrisma.prisma : undefined;
if (!cached && globalForPrisma.prisma) void globalForPrisma.prisma.$disconnect().catch(() => undefined);

export const prisma = cached ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaClass = PrismaClient;
}
