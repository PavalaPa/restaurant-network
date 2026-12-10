import { Suspense } from "react";
import { requireStaff } from "@/lib/guards";
import { ROLES } from "@/lib/roles";
import { getAdminOrders, getAdminReservations, getAdminStats } from "@/lib/orders";
import { actionsFor, statusClass } from "@/lib/order-status";
import { changeOrderStatus, changeReservationStatus } from "../actions/admin";
import AutoRefresh from "../kitchen/AutoRefresh";
import AdminNav from "./AdminNav";

async function AdminContent() {
  const s = await requireStaff([ROLES.manager]);

  if (s.restaurantId === null) {
    return (
      <div className="page-container">
        <p className="error-message">
          Ваша учётная запись не привязана к ресторану (Employee.RestaurantID).
          Обратитесь к системному администратору.
        </p>
      </div>
    );
  }

  const rid = s.restaurantId; // дальше все данные только этого ресторана
  const [orders, reservations, stats] = await Promise.all([
    getAdminOrders(rid),
    getAdminReservations(rid),
    getAdminStats(rid),
  ]);

  const cards = [
    { title: "Новые заказы", value: stats.newOrders, icon: "◷" },
    { title: "В работе", value: stats.inProgress, icon: "⌛" },
    { title: "Брони ждут ответа", value: stats.pendingReservations, icon: "☎" },
    { title: "Бронирования сегодня", value: stats.reservationsToday, icon: "▦" },
    { title: "Выручка за день", value: `${stats.revenueToday} ₽`, icon: "₽" },
  ];

  return (
    <div className="page-container">
      <AutoRefresh seconds={30} />

      <div className="page-heading">
        <span className="eyebrow">УПРАВЛЕНИЕ РЕСТОРАНОМ</span>
        <h1>Панель администратора</h1>
      </div>

      <div className="admin-welcome">
        <div>
          <h2>{s.name}</h2>
          {/* <p>{s.role}{rid ? "" : " · все рестораны"}</p> */}
          <p>{s.role} · {s.restaurantName}</p>
        </div>
        <span className="admin-avatar">{s.name[0]}</span>
      </div>

      <div className="stats-grid">
        {cards.map((c) => (
          <article className="stat-card" key={c.title}>
            <span className="stat-icon">{c.icon}</span>
            <p>{c.title}</p>
            <strong>{c.value}</strong>
          </article>
        ))}
      </div>

      <AdminNav active="orders" />

      <h2 className="admin-section-title">Бронирования</h2>
      {reservations.length === 0 && <p className="empty-message">Бронирований нет.</p>}
      {reservations.map((r) => (
        <article className="order-card" key={r.id}>
          <div className="order-head">
            <h3>Бронь №{r.id} · {r.date} в {r.time}</h3>
            <span className={`status ${statusClass(r.status)}`}>{r.status}</span>
          </div>
          <p className="order-meta">{r.restaurant} · гостей: {r.guests}</p>
          <p className="order-meta">
            Гость: {r.guest}, тел.{" "}
            <a href={`tel:${r.phone}`} className="text-link">{r.phone}</a>
          </p>
          {r.status === "Ожидает" && (
            <>
              <p className="order-meta">Позвоните гостю для уточнения, затем подтвердите бронь.</p>
              <div className="order-actions">
                <form action={changeReservationStatus}>
                  <input type="hidden" name="reservationId" value={r.id} />
                  <input type="hidden" name="to" value="Подтверждено" />
                  <button className="button button-primary">Подтвердить</button>
                </form>
                <form action={changeReservationStatus}>
                  <input type="hidden" name="reservationId" value={r.id} />
                  <input type="hidden" name="to" value="Отклонено" />
                  <button className="button button-danger">Отклонить</button>
                </form>
              </div>
            </>
          )}
        </article>
      ))}

      <h2 className="admin-section-title">Заказы</h2>
      {orders.length === 0 && <p className="empty-message">Оплаченных заказов пока нет.</p>}
      {orders.map((o) => (
        <article className="order-card" key={o.id}>
          <div className="order-head">
            <h3>Заказ №{o.id}</h3>
            <span className={`status ${statusClass(o.status)}`}>{o.status}</span>
          </div>
          <p className="order-meta">
            {o.createdAt} · {o.restaurant} · {o.method}{o.address ? `: ${o.address}` : ""}
          </p>
          <p className="order-meta">
            Гость: {o.guest}, <a href={`tel:${o.phone}`} className="text-link">{o.phone}</a>
          </p>
          <ul className="order-items">
            {o.items.map((i, n) => <li key={n}>{i.title} × {i.quantity}</li>)}
          </ul>
          {o.comment && <p className="order-meta">Комментарий: {o.comment}</p>}
          <p className="order-meta">Оплата: {o.payMethod} — {o.payStatus}</p>

          <div className="order-footer">
            <strong>{o.total} ₽</strong>
            <div className="order-actions">
              {actionsFor(s.role, o.status).map((a) => (
                <form action={changeOrderStatus} key={a.to}>
                  <input type="hidden" name="orderId" value={o.id} />
                  <input type="hidden" name="from" value={o.status} />
                  <input type="hidden" name="to" value={a.to} />
                  {a.danger && <input type="hidden" name="reason" value="Отклонено сотрудником" />}
                  <button className={`button ${a.danger ? "button-danger" : "button-primary"}`}>
                    {a.label}
                  </button>
                </form>
              ))}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
      <AdminContent />
    </Suspense>
  );
}

// import { Suspense } from "react";
// import { requireEmployee } from "@/lib/guards";
// import { getAdminOrders, getAdminStats } from "@/lib/orders";
// import { ORDER_ACTIONS, statusClass } from "@/lib/order-status";
// import { changeOrderStatus } from "../actions/admin";

// async function AdminContent() {
//   const session = await requireEmployee(); // не сотрудник → редирект
//   const [orders, stats] = await Promise.all([getAdminOrders(), getAdminStats()]);

//   const cards = [
//     { title: "Новые заказы", value: stats.newOrders, icon: "◷" },
//     { title: "В работе", value: stats.inProgress, icon: "⌛" },
//     { title: "Бронирования сегодня", value: stats.reservationsToday, icon: "▦" },
//     { title: "Выручка за день", value: `${stats.revenueToday} ₽`, icon: "₽" },
//   ];

//   return (
//     <div className="page-container">
//       <div className="page-heading">
//         <span className="eyebrow">УПРАВЛЕНИЕ РЕСТОРАНОМ</span>
//         <h1>Панель сотрудника</h1>
//       </div>

//       <div className="admin-welcome">
//         <div>
//           <h2>{session.name}</h2>
//           <p>Роль: {session.role}</p>
//         </div>
//         <span className="admin-avatar">{session.name[0]}</span>
//       </div>

//       <div className="stats-grid">
//         {cards.map((c) => (
//           <article className="stat-card" key={c.title}>
//             <span className="stat-icon">{c.icon}</span>
//             <p>{c.title}</p>
//             <strong>{c.value}</strong>
//           </article>
//         ))}
//       </div>

//       <h2 className="admin-section-title">Заказы</h2>

//       {orders.length === 0 && <p className="empty-message">Оплаченных заказов пока нет.</p>}

//       {orders.map((o) => (
//         <article className="order-card" key={o.id}>
//           <div className="order-head">
//             <h3>Заказ №{o.id}</h3>
//             <span className={`status ${statusClass(o.status)}`}>{o.status}</span>
//           </div>
//           <p className="order-meta">
//             {o.createdAt} · {o.restaurant} · {o.method}{o.address ? `: ${o.address}` : ""}
//           </p>
//           <p className="order-meta">Гость: {o.guest}, {o.phone}</p>
//           <ul className="order-items">
//             {o.items.map((i, n) => <li key={n}>{i.title} × {i.quantity}</li>)}
//           </ul>
//           {o.comment && <p className="order-meta">Комментарий: {o.comment}</p>}
//           <p className="order-meta">Оплата: {o.payMethod} — {o.payStatus}</p>

//           <div className="order-footer">
//             <strong>{o.total} ₽</strong>
//             <div className="order-actions">
//               {(ORDER_ACTIONS[o.status] ?? []).map((a) => (
//                 <form action={changeOrderStatus} key={a.to}>
//                   <input type="hidden" name="orderId" value={o.id} />
//                   <input type="hidden" name="from" value={o.status} />
//                   <input type="hidden" name="to" value={a.to} />
//                   {a.danger && <input type="hidden" name="reason" value="Отклонено сотрудником" />}
//                   <button className={`button ${a.danger ? "button-danger" : "button-primary"}`}>
//                     {a.label}
//                   </button>
//                 </form>
//               ))}
//             </div>
//           </div>
//         </article>
//       ))}
//     </div>
//   );
// }

// export default function AdminPage() {
//   return (
//     <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
//       <AdminContent />
//     </Suspense>
//   );
// }
// // import Link from "next/link";

// // const statistics = [
// //   { title: "Новые заказы", value: "12", icon: "◷" },
// //   { title: "В обработке", value: "8", icon: "⌛" },
// //   { title: "Бронирования сегодня", value: "6", icon: "▦" },
// //   { title: "Выручка за день", value: "48 500 ₽", icon: "₽" },
// // ];

// // export default function AdminPage() {
// //   return (
// //     <div className="page-container">
// //       <div className="page-heading">
// //         <span className="eyebrow">УПРАВЛЕНИЕ РЕСТОРАНОМ</span>
// //         <h1>Панель сотрудника</h1>
// //         <p>Основная информация о работе ресторана.</p>
// //       </div>

// //       <div className="admin-welcome">
// //         <div>
// //           <h2>Добро пожаловать!</h2>
// //           <p>Здесь собрана основная информация о текущей работе.</p>
// //         </div>
// //         <span className="admin-avatar">С</span>
// //       </div>

// //       <div className="stats-grid">
// //         {statistics.map((item) => (
// //           <article className="stat-card" key={item.title}>
// //             <span className="stat-icon">{item.icon}</span>
// //             <p>{item.title}</p>
// //             <strong>{item.value}</strong>
// //           </article>
// //         ))}
// //       </div>

// //       <h2 className="admin-section-title">Разделы управления</h2>

// //       <div className="admin-links">
// //         <Link href="/admin" className="admin-link-card">
// //           <span>▤</span>
// //           <div>
// //             <h3>Заказы</h3>
// //             <p>Просмотр заказов и изменение их статусов</p>
// //           </div>
// //           <span>→</span>
// //         </Link>

// //         <Link href="/admin" className="admin-link-card">
// //           <span>♨</span>
// //           <div>
// //             <h3>Меню</h3>
// //             <p>Управление блюдами, ценами и доступностью</p>
// //           </div>
// //           <span>→</span>
// //         </Link>

// //         <Link href="/admin" className="admin-link-card">
// //           <span>▦</span>
// //           <div>
// //             <h3>Бронирования</h3>
// //             <p>Просмотр и обработка бронирований столиков</p>
// //           </div>
// //           <span>→</span>
// //         </Link>
// //       </div>
// //     </div>
// //   );
// // }
