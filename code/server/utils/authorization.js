export function checkUserAuthorization(role, allowedRoles) {
  return Array.isArray(allowedRoles) && allowedRoles.includes(role);
}
