export const ADMIN_EMAILS = ["dio@katar10.com"];

export function isAdminEmail(email) {
  return ADMIN_EMAILS.includes((email ?? "").toLowerCase());
}
