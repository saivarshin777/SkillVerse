let token = sessionStorage.getItem("skillverse-token") || "";
export function setToken(value) {
  token = value;
  if (value) sessionStorage.setItem("skillverse-token", value);
  else sessionStorage.removeItem("skillverse-token");
}
export const hasToken = () => Boolean(token);
export async function api(path, method = "GET", body) {
  const response = await fetch("/api" + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response
    .json()
    .catch(() => ({ message: "The server returned an invalid response." }));
  if (!response.ok) {
    const error = new Error(data.message || "Request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}
