"use client";

import Link from "next/link";
import { useCart } from "../cart-context";
import { logout } from "../actions/auth";
import { roleHome } from "@/lib/roles";

export type HeaderUser = {
  kind: "guest" | "employee";
  name: string;
  role?: string;
};

// user === undefined — шапка ещё грузится, кнопки входа не показываем
export default function HeaderView({ user }: { user: HeaderUser | null | undefined }) {
  const { count } = useCart();
  const isStaff = user?.kind === "employee";
  const home = isStaff ? roleHome(user.role) : "/profile";

  return (
    <header className="header">
      <div className="header-inner">
        <Link href="/" className="logo">
          <span className="logo-icon">R</span>
          <span>RESTAURANT<span className="logo-accent">.</span></span>
        </Link>

        <nav className="navigation">
          <Link href="/">Главная</Link>
          <Link href="/menu">Меню</Link>
          <Link href="/reservations">Бронирование</Link>
          <Link href={home}>{isStaff ? user.role || "Кабинет" : "Личный кабинет"}</Link>
        </nav>

        <div className="header-actions">
          <Link href="/cart" className="cart-link">
            Корзина
            <span className="cart-count">{count}</span>
          </Link>

          {user === undefined ? null : user ? (
            <>
              <Link href={home} className="user-link">{user.name}</Link>
              <form action={logout}>
                <button className="button button-dark">Выйти</button>
              </form>
            </>
          ) : (
            <Link href="/login" className="button button-dark">Войти</Link>
          )}
        </div>
      </div>
    </header>
  );
}