const DB_ERROR_CODES = new Set(["P1001", "P1002", "P1017"]);

export function isDatabaseConnectivityError(error) {
  const code = String(error?.code || "");
  if (DB_ERROR_CODES.has(code)) return true;

  const message = String(error?.message || "").toLowerCase();
  if (!message) return false;

  const signals = [
    "can't reach database server",
    "could not connect",
    "connection refused",
    "connection terminated",
    "server closed the connection",
    "econnrefused",
    "enotfound",
    "etimedout",
    "socket hang up",
  ];

  return signals.some((signal) => message.includes(signal));
}

export function getDatabaseUnavailableMessage() {
  return "Database is temporarily unreachable. Please retry in a minute.";
}
