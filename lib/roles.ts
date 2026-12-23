export const ROLES = {
  sysadmin: "Системный администратор",
  manager: "Администратор ресторана",
  analyst: "Аналитик",
  technologist: "Технолог",
  cook: "Повар",
} as const;

export function roleHome(role?: string) {
  switch (role) {
    case ROLES.manager: return "/admin";
    case ROLES.cook: return "/kitchen";
    case ROLES.analyst: return "/analytics";
    default: return "/staff"; // остальные роли — заглушка до следующих этапов
  }
}