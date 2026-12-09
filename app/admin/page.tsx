
import Link from "next/link";

const statistics = [
  { title: "Новые заказы", value: "12", icon: "◷" },
  { title: "В обработке", value: "8", icon: "⌛" },
  { title: "Бронирования сегодня", value: "6", icon: "▦" },
  { title: "Выручка за день", value: "48 500 ₽", icon: "₽" },
];

export default function AdminPage() {
  return (
    <div className="page-container">
      <div className="page-heading">
        <span className="eyebrow">УПРАВЛЕНИЕ РЕСТОРАНОМ</span>
        <h1>Панель сотрудника</h1>
        <p>Основная информация о работе ресторана.</p>
      </div>

      <div className="admin-welcome">
        <div>
          <h2>Добро пожаловать!</h2>
          <p>Здесь собрана основная информация о текущей работе.</p>
        </div>
        <span className="admin-avatar">С</span>
      </div>

      <div className="stats-grid">
        {statistics.map((item) => (
          <article className="stat-card" key={item.title}>
            <span className="stat-icon">{item.icon}</span>
            <p>{item.title}</p>
            <strong>{item.value}</strong>
          </article>
        ))}
      </div>

      <h2 className="admin-section-title">Разделы управления</h2>

      <div className="admin-links">
        <Link href="/admin" className="admin-link-card">
          <span>▤</span>
          <div>
            <h3>Заказы</h3>
            <p>Просмотр заказов и изменение их статусов</p>
          </div>
          <span>→</span>
        </Link>

        <Link href="/admin" className="admin-link-card">
          <span>♨</span>
          <div>
            <h3>Меню</h3>
            <p>Управление блюдами, ценами и доступностью</p>
          </div>
          <span>→</span>
        </Link>

        <Link href="/admin" className="admin-link-card">
          <span>▦</span>
          <div>
            <h3>Бронирования</h3>
            <p>Просмотр и обработка бронирований столиков</p>
          </div>
          <span>→</span>
        </Link>
      </div>
    </div>
  );
}
