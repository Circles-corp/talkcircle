export function shouldUseMocks(
  setting: string | undefined,
  isDev: boolean,
): boolean {
  const normalized = setting === undefined ? "" : setting.trim().toLowerCase();
  if (normalized === "true") {
    return true;
  }
  if (normalized === "false") {
    return false;
  }
  return isDev;
}
