import { redirect } from "next/navigation";
import { getSession } from "./session";
import { getStaff } from "./staff";
import { roleHome } from "./roles";

export async function requireGuest(next = "/profile") {
  const s = await getSession();
  if (!s) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (s.kind !== "guest") redirect(roleHome((await getStaff(s))?.role));
  return s;
}

// allowed не задан = пускаем любого активного сотрудника
export async function requireStaff(allowed?: string[]) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.kind !== "employee") redirect("/profile");

  const staff = await getStaff(s);
  if (!staff) redirect("/login"); // уволен или заблокирован
  if (allowed && !allowed.includes(staff.role)) redirect(roleHome(staff.role));
  return staff;
}

// import { redirect } from "next/navigation";
// import { getSession } from "./session";
// import { roleHome } from "./roles";

// export async function requireGuest(next = "/profile") {
//   const s = await getSession();
//   if (!s) redirect(`/login?next=${encodeURIComponent(next)}`);
//   if (s.kind !== "guest") redirect(roleHome(s.role));
//   return s;
// }

// // allowed не задан = пускаем любого сотрудника
// export async function requireStaff(allowed?: string[]) {
//   const s = await getSession();
//   if (!s) redirect("/login");
//   if (s.kind !== "employee") redirect("/profile");
//   if (allowed && !allowed.includes(s.role ?? "")) redirect(roleHome(s.role));
//   return s;
// }
// // import { redirect } from "next/navigation";
// // import { getSession, type Session } from "./session";

// // // Пусто = в админку допускается любой активный сотрудник.
// // // Чтобы ограничить, впишите значения из Employee.Role, например ["Администратор", "Менеджер"]
// // const ADMIN_ROLES: string[] = [];

// // export function canManage(s: Session | null): s is Session {
// //   return (
// //     !!s &&
// //     s.kind === "employee" &&
// //     (ADMIN_ROLES.length === 0 || ADMIN_ROLES.includes(s.role ?? ""))
// //   );
// // }

// // export async function requireGuest(next = "/profile") {
// //   const s = await getSession();
// //   if (!s) redirect(`/login?next=${encodeURIComponent(next)}`);
// //   if (s.kind !== "guest") redirect("/admin");
// //   return s;
// // }

// // export async function requireEmployee() {
// //   const s = await getSession();
// //   if (!canManage(s)) redirect(s ? "/profile" : "/login?next=/admin");
// //   return s;
// // }

