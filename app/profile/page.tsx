
import Link from "next/link";

export default function ProfilePage() {
  return (
    <div className="page-container">
      <div className="page-heading">
        <span className="eyebrow">ВАШ АККАУНТ</span>
        <h1>Личный кабинет</h1>
        <p>Управляйте своими данными, заказами и бронированиями.</p>
      </div>

      <div className="profile-layout">
        <aside className="profile-menu">
          <div className="profile-avatar">Г</div>
          <h3>Гость</h3>
          <p>Пользователь</p>
          <Link href="/login" className="button button-outline full-button">
            Войти в аккаунт
          </Link>
        </aside>

        <div className="profile-content">
          <section className="profile-section">
            <h2>Личные данные</h2>
            <p>После авторизации здесь будут отображаться ваши имя, телефон и электронная почта.</p>
          </section>

          <section className="profile-section">
            <h2>История заказов</h2>
            <p className="empty-message">Пока нет оформленных заказов.</p>
            <Link href="/menu" className="text-link">Перейти к меню →</Link>
          </section>

          <section className="profile-section">
            <h2>Мои бронирования</h2>
            <p className="empty-message">У вас пока нет бронирований.</p>
            <Link href="/reservations" className="text-link">
              Забронировать столик →
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
