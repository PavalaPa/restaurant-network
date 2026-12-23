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
