import sql from "mssql";

const config: sql.config = {
  server: process.env.DB_SERVER!,
  port: Number(process.env.DB_PORT ?? 1433),
  database: process.env.DB_NAME!,
  user: process.env.DB_USER!,
  password: process.env.DB_PASSWORD!,
  options: {
    encrypt: false,              // для локального сервера
    trustServerCertificate: true,
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};

// Один пул на всё приложение (иначе в dev при каждой перезагрузке открывается новый)
const globalForDb = globalThis as unknown as {
  pool?: Promise<sql.ConnectionPool>;
};

export function getPool() {
  if (!globalForDb.pool) {
    globalForDb.pool = new sql.ConnectionPool(config)
      .connect()
      .catch((err) => {
        globalForDb.pool = undefined; // чтобы можно было повторить попытку
        throw err;
      });
  }
  return globalForDb.pool;
}

export { sql };