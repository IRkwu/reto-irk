export const TOKEN_STORAGE_KEY = "reto_irk_token";
export const USER_STORAGE_KEY = "reto_irk_user";
export const SESSION_EXPIRED_EVENT = "reto-irk:session-expired";

function getToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

function isFormData(body) {
  return body instanceof FormData;
}

function isUrlEncoded(body) {
  return body instanceof URLSearchParams;
}

function buildUrl(endpoint, query) {
  const url = new URL(`/api${endpoint}`, window.location.origin);

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  });

  return url.toString();
}

async function parseResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  return response.text();
}

function getErrorMessage(data) {
  let message = data?.detail || data?.message || "Error en la solicitud";

  if (Array.isArray(message)) {
    message = message
      .map((error) => `${error.loc?.join(".") || "campo"}: ${error.msg}`)
      .join(" | ");
  }

  if (typeof message === "object") {
    message = JSON.stringify(message);
  }

  return message;
}

export async function apiRequest(endpoint, options = {}) {
  const {
    body,
    headers: customHeaders,
    query,
    skipAuth = false,
    ...requestOptions
  } = options;
  const token = getToken();
  const headers = { ...(customHeaders || {}) };

  if (token && !skipAuth) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (
    body &&
    !isFormData(body) &&
    !isUrlEncoded(body) &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  const url = buildUrl(endpoint, query);

  try {
    response = await fetch(url, {
      ...requestOptions,
      headers,
      body:
        body && !isFormData(body) && !isUrlEncoded(body)
          ? JSON.stringify(body)
          : body,
    });
  } catch {
    throw new Error(
      "No se pudo conectar con la API. Revisa que el backend este activo."
    );
  }

  const data = await parseResponse(response);

  if (!response.ok) {
    if (response.status === 401 && !skipAuth && token === getToken()) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    const error = new Error(getErrorMessage(data));
    error.status = response.status;
    throw error;
  }

  return data;
}
