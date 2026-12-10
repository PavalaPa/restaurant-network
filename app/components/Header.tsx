import { getSession } from "@/lib/session";
import { getStaff } from "@/lib/staff";
import HeaderView, { type HeaderUser } from "./HeaderView";

export default async function Header() {
  const s = await getSession();
  let user: HeaderUser | null = null;

  if (s?.kind === "guest") {
    user = { kind: "guest", name: s.name };
  } else if (s?.kind === "employee") {
    const staff = await getStaff(s);
    if (staff) user = { kind: "employee", name: staff.name, role: staff.role };
  }

  return <HeaderView user={user} />;
}
// import { getSession } from "@/lib/session";
// import HeaderView from "./HeaderView";

// export default async function Header() {
//   const s = await getSession();
//   return (
//     <HeaderView
//       user={s ? { kind: s.kind, name: s.name, role: s.role } : null}
//     />
//   );
// }
