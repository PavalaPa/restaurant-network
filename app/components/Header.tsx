
"use client";

import Link from "next/link";
import { useCart } from "../cart-context";

export default function Header() {
  const { count } = useCart();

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
          <Link href="/profile">Личный кабинет</Link>
        </nav>

        <div className="header-actions">
          <Link href="/cart" className="cart-link">
            Корзина
            <span className="cart-count">{count}</span>
          </Link>
          <Link href="/login" className="button button-dark">
            Войти
          </Link>
        </div>
      </div>
    </header>
  );
}
