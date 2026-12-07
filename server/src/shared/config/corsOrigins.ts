export const APP_ORIGINS: readonly string[] = [
  "capacitor://localhost",
  "https://localhost",
];

export function buildAllowedOrigins(clientOrigin: string): string[] {
  const webOrigin = new URL(clientOrigin).origin;
  const origins = new Set<string>([webOrigin, ...APP_ORIGINS]);
  return [...origins];
}
