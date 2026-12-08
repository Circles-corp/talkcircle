const CLIENT_HEADER = "X-Client";
const APP_CLIENT = "app";

export function applyAppHeaders(
  headers: Headers,
  isNative: boolean,
  token: string | null,
): Headers {
  if (!isNative) {
    return headers;
  }
  headers.set(CLIENT_HEADER, APP_CLIENT);
  if (token !== null) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}
