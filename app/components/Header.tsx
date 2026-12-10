import { getSession } from "@/lib/session";
import HeaderView from "./HeaderView";

export default async function Header() {
  const s = await getSession();
  return (
    <HeaderView
      user={s ? { kind: s.kind, name: s.name, role: s.role } : null}
    />
  );
}
// "use client";

// import Link from "next/link";
// import { usePathname } from "next/navigation";
// import { useEffect, useState } from "react";
// import { useCart } from "../cart-context";
// import { logout } from "../actions/auth";

// type User = { kind: "guest" | "employee"; name: string } | null;

// export default function Header() {
//   const { count } = useCart();
//   const pathname = usePathname();
//   const [user, setUser] = useState<User>(null);

//   useEffect(() => {
//     fetch("/api/auth/me", { cache: "no-store" })
//       .then((r) => r.json())
//       .then((d) => setUser(d.user))
//       .catch(() => setUser(null));
//   }, [pathname]);

//   return (
//     <header className="header">
//       <div className="header-inner">
//         <Link href="/" className="logo">
//           <span className="logo-icon">R</span>
//           <span>RESTAURANT<span className="logo-accent">.</span></span>
//         </Link>

//         <nav className="navigation">
//           <Link href="/">Главная</Link>
//           <Link href="/menu">Меню</Link>
//           <Link href="/reservations">Бронирование</Link>
//           {user?.kind === "employee" ? (
//             <Link href="/admin">Панель сотрудника</Link>
//           ) : (
//             <Link href="/profile">Личный кабинет</Link>
//           )}
//         </nav>

//         <div className="header-actions">
//           <Link href="/cart" className="cart-link">
//             Корзина
//             <span className="cart-count">{count}</span>
//           </Link>

//           {user ? (
//             <>
//               <Link
//                 href={user.kind === "employee" ? "/admin" : "/profile"}
//                 className="user-link"
//               >
//                 {user.name}
//               </Link>
//               <form action={logout}>
//                 <button className="button button-dark">Выйти</button>
//               </form>
//             </>
//           ) : (
//             <Link href="/login" className="button button-dark">Войти</Link>
//           )}
//         </div>
//       </div>
//     </header>
//   );
// }
