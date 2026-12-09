
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <Link href="/" className="logo footer-logo">
            RESTAURANT<span className="logo-accent">.</span>
          </Link>
          <p>Вкусные моменты начинаются здесь.</p>
        </div>

        <div className="footer-links">
          <Link href="/menu">Меню</Link>
          <Link href="/reservations">Бронирование</Link>
          <Link href="/profile">Личный кабинет</Link>
        </div>

        <p className="copyright">© 2026 Restaurant Network</p>
      </div>
    </footer>
  );
}
