import postgres from "postgres";

type SqlClient = ReturnType<typeof postgres>;

const globalForSql = globalThis as unknown as {
  sqlClient?: SqlClient;
};

function getSqlClient(): SqlClient {
  if (globalForSql.sqlClient) {
    return globalForSql.sqlClient;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  // Disable prepared statements because Supabase transaction pooling may route queries across pooled connections
  const client = postgres(connectionString, {
    prepare: false,
    max: 5,
  });

  if (process.env.NODE_ENV !== "production") {
    globalForSql.sqlClient = client;
  }

  return client;
}

export const sql: SqlClient = new Proxy((() => {}) as unknown as SqlClient, {
  apply(_target, thisArg, argArray) {
    const client = getSqlClient();
    return Reflect.apply(client as unknown as (...args: unknown[]) => unknown, thisArg, argArray);
  },
  get(_target, prop, receiver) {
    const client = getSqlClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
  has(_target, prop) {
    return Reflect.has(getSqlClient(), prop);
  },
  ownKeys() {
    return Reflect.ownKeys(getSqlClient());
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Reflect.getOwnPropertyDescriptor(getSqlClient(), prop);
  },
});