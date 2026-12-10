
import { Suspense } from "react";
import Link from "next/link";
import { requireGuest } from "@/lib/guards";
import {
  getGuest,
  getGuestOrders,
  getGuestReservations,
  getActivePromos,
} from "@/lib/orders";
import { statusClass } from "@/lib/order-status";
import { describePromo } from "@/lib/promo-format";
import { logout } from "../actions/auth";

async function ProfileContent() {
  const session = await requireGuest("/profile");

  const [guest, orders, reservations, promos] = await Promise.all([
    getGuest(session.id),
    getGuestOrders(session.id),
    getGuestReservations(session.id),
    getActivePromos(session.id),
  ]);

  return (
    <div className="page-container">
      <div className="page-heading">
        <span className="eyebrow">ВАШ АККАУНТ</span>
        <h1>Личный кабинет</h1>
        <p>Ваши данные, заказы и бронирования.</p>
      </div>

      <div className="profile-layout">
        <aside className="profile-menu">
          <div className="profile-avatar">{guest.name[0]}</div>
          <h3>{guest.name}</h3>
          <p>
            {guest.email}
            <br />
            {guest.phone}
          </p>

          <form action={logout}>
            <button className="button button-outline full-button">
              Выйти
            </button>
          </form>
        </aside>

        <div className="profile-content">
          {/* История заказов */}
          <section className="profile-section">
            <h2>История заказов</h2>

            {orders.length === 0 ? (
              <>
                <p className="empty-message">
                  Пока нет оформленных заказов.
                </p>
                <Link href="/menu" className="text-link">
                  Перейти к меню →
                </Link>
              </>
            ) : (
              orders.map((o) => (
                <article className="order-card" key={o.id}>
                  <div className="order-head">
                    <h3>Заказ №{o.id}</h3>
                    <span className={`status ${statusClass(o.status)}`}>
                      {o.status}
                    </span>
                  </div>

                  <p className="order-meta">
                    {o.createdAt} · {o.restaurant} · {o.method}
                    {o.address ? `: ${o.address}` : ""}
                  </p>

                  <ul className="order-items">
                    {o.items.map((i, n) => (
                      <li key={n}>
                        {i.title} × {i.quantity}
                      </li>
                    ))}
                  </ul>

                  <div className="order-footer">
                    <strong>{o.total} ₽</strong>

                    {o.status === "Ожидает оплаты" && (
                      <Link
                        href={`/payment/${o.id}`}
                        className="button button-primary"
                      >
                        Оплатить
                      </Link>
                    )}
                  </div>
                </article>
              ))
            )}
          </section>

          {/* Мои бронирования */}
          <section className="profile-section">
            <h2>Мои бронирования</h2>

            {reservations.length === 0 ? (
              <>
                <p className="empty-message">
                  У вас пока нет бронирований.
                </p>
                <Link href="/reservations" className="text-link">
                  Забронировать столик →
                </Link>
              </>
            ) : (
              reservations.map((r) => (
                <article className="order-card" key={r.id}>
                  <div className="order-head">
                    <h3>{r.restaurant}</h3>
                    <span className={`status ${statusClass(r.status)}`}>
                      {r.status}
                    </span>
                  </div>

                  <p className="order-meta">
                    {r.date} в {r.time} · гостей: {r.guests}
                  </p>

                  {r.status === "Ожидает" && (
                    <p className="order-meta">
                      Ресторан скоро позвонит вам для подтверждения.
                    </p>
                  )}

                  {r.status === "Подтверждено" && (
                    <p className="success-message">
                      Столик подтверждён рестораном. Ждём вас!
                    </p>
                  )}

                  {r.status === "Отклонено" && (
                    <p className="error-message">
                      Ресторан не смог принять бронь. Попробуйте другое время.
                    </p>
                  )}
                </article>
              ))
            )}
          </section>

          {/* Доступные промокоды */}
          <section className="profile-section">
            <h2>Доступные промокоды</h2>

            {promos.length === 0 ? (
              <p className="empty-message">
                Сейчас нет активных промокодов.
              </p>
            ) : (
              promos.map((p) => (
                <div className="promo-card" key={p.code}>
                  <div>
                    <span className="promo-code">{p.code}</span>
                    <p className="order-meta">
                      {describePromo(p)} · до {p.validTo}
                    </p>
                  </div>
                </div>
              ))
            )}

            <Link href="/cart" className="text-link">
              Применить при оформлении →
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="page-container">
          <p className="empty-message">Загружаем…</p>
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}


// import { Suspense } from "react";
// import Link from "next/link";
// import { requireGuest } from "@/lib/guards";
// import { getGuest, getGuestOrders, getGuestReservations } from "@/lib/orders";
// import { statusClass } from "@/lib/order-status";
// import { logout } from "../actions/auth";

// async function ProfileContent() {
//   const session = await requireGuest("/profile");
//   const [guest, orders, reservations] = await Promise.all([
//     getGuest(session.id),
//     getGuestOrders(session.id),
//     getGuestReservations(session.id),
//   ]);

//   return (
//     <div className="page-container">
//       <div className="page-heading">
//         <span className="eyebrow">ВАШ АККАУНТ</span>
//         <h1>Личный кабинет</h1>
//         <p>Ваши данные, заказы и бронирования.</p>
//       </div>

//       <div className="profile-layout">
//         <aside className="profile-menu">
//           <div className="profile-avatar">{guest.name[0]}</div>
//           <h3>{guest.name}</h3>
//           <p>{guest.email}<br />{guest.phone}</p>
//           <form action={logout}>
//             <button className="button button-outline full-button">Выйти</button>
//           </form>
//         </aside>

//         <div className="profile-content">
//           <section className="profile-section">
//             <h2>История заказов</h2>
//             {orders.length === 0 ? (
//               <>
//                 <p className="empty-message">Пока нет оформленных заказов.</p>
//                 <Link href="/menu" className="text-link">Перейти к меню →</Link>
//               </>
//             ) : (
//               orders.map((o) => (
//                 <article className="order-card" key={o.id}>
//                   <div className="order-head">
//                     <h3>Заказ №{o.id}</h3>
//                     <span className={`status ${statusClass(o.status)}`}>{o.status}</span>
//                   </div>
//                   <p className="order-meta">
//                     {o.createdAt} · {o.restaurant} · {o.method}
//                     {o.address ? `: ${o.address}` : ""}
//                   </p>
//                   <ul className="order-items">
//                     {o.items.map((i, n) => (
//                       <li key={n}>{i.title} × {i.quantity}</li>
//                     ))}
//                   </ul>
//                   <div className="order-footer">
//                     <strong>{o.total} ₽</strong>
//                     {o.status === "Ожидает оплаты" && (
//                       <Link href={`/payment/${o.id}`} className="button button-primary">Оплатить</Link>
//                     )}
//                   </div>
//                 </article>
//               ))
//             )}
//           </section>

//           <section className="profile-section">
//             <h2>Мои бронирования</h2>
//             {reservations.length === 0 ? (
//               <>
//                 <p className="empty-message">У вас пока нет бронирований.</p>
//                 <Link href="/reservations" className="text-link">Забронировать столик →</Link>
//               </>
//             ) : (
//               reservations.map((r) => (
//                 <article className="order-card" key={r.id}>
//                   <div className="order-head">
//                     <h3>{r.restaurant}</h3>
//                     <span className="status">{r.status}</span>
//                   </div>
//                   <p className="order-meta">{r.date} в {r.time} · гостей: {r.guests}</p>
//                 </article>
//               ))
//             )}
//           </section>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function ProfilePage() {
//   return (
//     <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
//       <ProfileContent />
//     </Suspense>
//   );
// }
// import Link from "next/link";

// export default function ProfilePage() {
//   return (
//     <div className="page-container">
//       <div className="page-heading">
//         <span className="eyebrow">ВАШ АККАУНТ</span>
//         <h1>Личный кабинет</h1>
//         <p>Управляйте своими данными, заказами и бронированиями.</p>
//       </div>

//       <div className="profile-layout">
//         <aside className="profile-menu">
//           <div className="profile-avatar">Г</div>
//           <h3>Гость</h3>
//           <p>Пользователь</p>
//           <Link href="/login" className="button button-outline full-button">
//             Войти в аккаунт
//           </Link>
//         </aside>

//         <div className="profile-content">
//           <section className="profile-section">
//             <h2>Личные данные</h2>
//             <p>После авторизации здесь будут отображаться ваши имя, телефон и электронная почта.</p>
//           </section>

//           <section className="profile-section">
//             <h2>История заказов</h2>
//             <p className="empty-message">Пока нет оформленных заказов.</p>
//             <Link href="/menu" className="text-link">Перейти к меню →</Link>
//           </section>

//           <section className="profile-section">
//             <h2>Мои бронирования</h2>
//             <p className="empty-message">У вас пока нет бронирований.</p>
//             <Link href="/reservations" className="text-link">
//               Забронировать столик →
//             </Link>
//           </section>
//         </div>
//       </div>
//     </div>
//   );
// }
