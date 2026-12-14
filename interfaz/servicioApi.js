const SESSION_KEY = "sake_auth";
const DEFAULT_BASE_URL = import.meta.env.DEV ? "" : "http://localhost:8081";
const BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
const PUBLIC_AUTH_PATHS = new Set([
  "/api/v1/auth/register",
  "/api/v1/auth/login",
  "/api/v1/auth/google",
  "/api/v1/auth/refresh",
]);
const PUBLIC_API_REQUESTS = new Set([
  "GET /api/v1/productos",
  "GET /api/v1/categorias",
  "POST /api/v1/contacto",
]);

let refreshRequest = null;

function isPublicRequest(method, path) {
  return PUBLIC_AUTH_PATHS.has(path)
    || PUBLIC_API_REQUESTS.has(`${method} ${path}`)
    || (method === "GET" && path.startsWith("/api/v1/pagos/transbank/orden/"));
}

export class ApiError extends Error {
  constructor(message, status = 0, details = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function getSession() {
  try {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) return null;
    const session = JSON.parse(stored);
    return session?.accessToken && session?.refreshToken && session?.usuario ? session : null;
  } catch {
    return null;
  }
}

export function saveSession(tokens) {
  if (!tokens?.accessToken || !tokens?.refreshToken || !tokens?.usuario) {
    throw new ApiError("El servidor devolvió una sesión incompleta.");
  }
  const session = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    usuario: tokens.usuario,
  };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("sake:session-changed"));
  return session;
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("sake:session-changed"));
}

export function updateSessionUser(usuario) {
  const session = getSession();
  if (!session) return;
  saveSession({ ...session, usuario });
}

async function readResponse(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function errorFromResponse(response, body) {
  const messages = {
    400: "Revisa los datos ingresados.",
    401: "Tu sesión venció o tus credenciales no son válidas. Inicia sesión nuevamente.",
    403: "No tienes permiso para realizar esta acción.",
    404: "No se encontró el recurso solicitado.",
    409: "La operación entra en conflicto con los datos actuales.",
  };
  return new ApiError(body?.message || messages[response.status] || `El servidor respondió con error ${response.status}.`,
    response.status, body?.details || {});
}

async function refreshSession() {
  if (!refreshRequest) {
    refreshRequest = (async () => {
      const session = getSession();
      if (!session?.refreshToken) throw new ApiError("No hay una sesión renovable.", 401);
      let response;
      try {
        response = await fetch(`${BASE_URL}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: session.refreshToken }),
        });
      } catch {
        throw new ApiError("No se pudo conectar con el servidor para renovar la sesión.");
      }
      const body = await readResponse(response);
      if (!response.ok) throw errorFromResponse(response, body);
      return saveSession(body);
    })();
  }

  try {
    return await refreshRequest;
  } finally {
    refreshRequest = null;
  }
}

async function request(path, { method = "GET", body, headers = {}, retry = true } = {}) {
  const session = getSession();
  const requestHeaders = new Headers(headers);
  const publicRequest = isPublicRequest(method, path);
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");
  if (session?.accessToken && !publicRequest) requestHeaders.set("Authorization", `Bearer ${session.accessToken}`);

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: requestHeaders,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor. Comprueba que esté ejecutándose y vuelve a intentar.");
  }

  if (response.status === 401 && retry && session?.refreshToken && !publicRequest) {
    try {
      await refreshSession();
      return request(path, { method, body, headers, retry: false });
    } catch (refreshError) {
      clearSession();
      window.dispatchEvent(new CustomEvent("sake:session-expired"));
      if (refreshError instanceof ApiError) throw refreshError;
      throw new ApiError("Tu sesión venció. Inicia sesión nuevamente.", 401);
    }
  }

  if (response.status === 401 && !retry && !publicRequest) {
    clearSession();
    window.dispatchEvent(new CustomEvent("sake:session-expired"));
  }

  const responseBody = await readResponse(response);
  if (!response.ok) throw errorFromResponse(response, responseBody);
  return responseBody;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: "POST", body }),
  put: (path, body) => request(path, { method: "PUT", body }),
  delete: (path) => request(path, { method: "DELETE" }),
  baseUrl: BASE_URL,
};
