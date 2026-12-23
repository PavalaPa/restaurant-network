"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "../cart-context";
import { createOrder, type OrderState } from "../actions/orders";
import type { Restaurant } from "@/lib/queries";
import { calcDiscount, describePromo, type Promo } from "@/lib/promo-format";
import { DELIVERY_COST } from "@/lib/delivery";

export default function CheckoutForm({
  restaurants,
  promos,
}: {
  restaurants: Restaurant[];
  promos: Promo[];
}) {
  const router = useRouter();
  const { items, total, clearCart } = useCart();
  const [state, action, pending] = useActionState<OrderState, FormData>(createOrder, {});

  const [method, setMethod] = useState("Самовывоз");
  const [promoInput, setPromoInput] = useState("");

  useEffect(() => {
    if (state.orderId) {
      clearCart();
      router.push(`/payment/${state.orderId}`);
    }
  }, [state.orderId, clearCart, router]);

  const promo = promos.find(
    (p) => p.code.toLowerCase() === promoInput.trim().toLowerCase()
  );
  const discount = promo
    ? calcDiscount(
        promo,
        items.map((i) => ({ category: i.dish.category, price: i.dish.price, quantity: i.quantity }))
      )
    : 0;
  const deliveryCost = method === "Доставка" ? DELIVERY_COST : 0;

  // Заказ создан: форму больше не показываем, пока идёт переход к оплате
  if (state.orderId) {
    return (
      <div className="page-container empty-cart">
        <h1>Заказ оформлен</h1>
        <p>Переходим к оплате…</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="page-container empty-cart">
        <span className="empty-icon">🛍</span>
        <h1>Корзина пуста</h1>
        <Link href="/menu" className="button button-primary">Перейти в меню</Link>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-heading">
        <span className="eyebrow">ОФОРМЛЕНИЕ</span>
        <h1>Оформление заказа</h1>
      </div>

      <div className="cart-layout">
        <form className="form-card" action={action}>
          <input
            type="hidden"
            name="items"
            value={JSON.stringify(items.map((i) => ({ dishId: i.dish.id, quantity: i.quantity })))}
          />

          <label>Ресторан
            <select name="restaurantId" defaultValue={restaurants[0]?.id}>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>{r.name} — {r.address}</option>
              ))}
            </select>
          </label>

          <label>Способ получения
            <select name="method" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option>Самовывоз</option>
              <option>Доставка</option>
            </select>
          </label>

          {method === "Доставка" && (
            <label>Адрес доставки
              <input name="address" required minLength={5} placeholder="Улица, дом, квартира" />
            </label>
          )}

          <label>Промокод
            <input
              name="promo"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Необязательно"
            />
          </label>

          {promos.length > 0 && (
            <div className="promo-chips">
              {promos.map((p) => (
                <button
                  type="button"
                  key={p.code}
                  className="promo-chip"
                  onClick={() => setPromoInput(p.code)}
                >
                  {p.code} · {describePromo(p)}
                </button>
              ))}
            </div>
          )}

          {promoInput.trim() && !promo && (
            <p className="error-message">Промокод не найден, недействителен или уже использован.</p>
          )}
          {promo && discount === 0 && (
            <p className="error-message">Промокод не подходит к блюдам в корзине.</p>
          )}
          {promo && discount > 0 && (
            <p className="success-message">Промокод применён: −{discount} ₽</p>
          )}

          <label>Комментарий к заказу
            <input name="comment" maxLength={1000} placeholder="Необязательно" />
          </label>

          <button className="button button-primary full-button" disabled={pending}>
            {pending ? "Оформляем…" : "Перейти к оплате"}
          </button>

          {state.error && <p className="error-message">{state.error}</p>}
        </form>

        <aside className="order-summary">
          <h2>Ваш заказ</h2>
          {items.map(({ dish, quantity }) => (
            <div className="summary-row" key={dish.id}>
              <span>{dish.name} × {quantity}</span>
              <span>{dish.price * quantity} ₽</span>
            </div>
          ))}
          {discount > 0 && (
            <div className="summary-row"><span>Скидка</span><span>−{discount} ₽</span></div>
          )}
          <div className="summary-row">
            <span>Доставка</span>
            <span>{method === "Доставка" ? `${DELIVERY_COST} ₽` : "—"}</span>
          </div>
          <div className="summary-total">
            <span>Итого</span>
            <strong>{total - discount + deliveryCost} ₽</strong>
          </div>
          <p className="summary-note">Итоговую сумму окончательно считает сервер.</p>
        </aside>
      </div>
    </div>
  );
}
// "use client";

// import Link from "next/link";
// import { useActionState, useEffect, useState } from "react";
// import { useRouter } from "next/navigation";
// import { useCart } from "../cart-context";
// import { createOrder, type OrderState } from "../actions/orders";
// import type { Restaurant, Zone } from "@/lib/queries";
// import { calcDiscount, describePromo, type Promo } from "@/lib/promo-format";

// export default function CheckoutForm({
//   restaurants,
//   zones,
//   promos,
// }: {
//   restaurants: Restaurant[];
//   zones: Zone[];
//   promos: Promo[];
// }) {
//   const router = useRouter();
//   const { items, total, clearCart } = useCart();
//   const [state, action, pending] = useActionState<OrderState, FormData>(createOrder, {});

//   const [restaurantId, setRestaurantId] = useState(String(restaurants[0]?.id ?? ""));
//   const [method, setMethod] = useState("Самовывоз");
//   const [zoneId, setZoneId] = useState("");
//   const [promoInput, setPromoInput] = useState("");

//   useEffect(() => {
//     if (state.orderId) {
//       clearCart();
//       router.push(`/payment/${state.orderId}`);
//     }
//     // зависимость только от orderId: clearCart пересоздаётся при каждом рендере
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [state.orderId]);

//   const promo = promos.find(
//     (p) => p.code.toLowerCase() === promoInput.trim().toLowerCase()
//   );
//   const discount = promo
//     ? calcDiscount(
//         promo,
//         items.map((i) => ({ category: i.dish.category, price: i.dish.price, quantity: i.quantity }))
//       )
//     : 0;
//   const afterDiscount = total - discount;

//   const zoneList = zones.filter((z) => String(z.restaurantId) === restaurantId);
//   const zone = zoneList.find((z) => String(z.id) === zoneId);
//   const deliveryCost =
//     method === "Доставка" && zone
//       ? zone.freeFrom !== null && afterDiscount >= zone.freeFrom ? 0 : zone.cost
//       : 0;

//   if (items.length === 0 && !state.orderId) {
//     return (
//       <div className="page-container empty-cart">
//         <span className="empty-icon">🛍</span>
//         <h1>Корзина пуста</h1>
//         <Link href="/menu" className="button button-primary">Перейти в меню</Link>
//       </div>
//     );
//   }

//   return (
//     <div className="page-container">
//       <div className="page-heading">
//         <span className="eyebrow">ОФОРМЛЕНИЕ</span>
//         <h1>Оформление заказа</h1>
//       </div>

//       <div className="cart-layout">
//         <form className="form-card" action={action}>
//           <input
//             type="hidden"
//             name="items"
//             value={JSON.stringify(items.map((i) => ({ dishId: i.dish.id, quantity: i.quantity })))}
//           />

//           <label>Ресторан
//             <select
//               name="restaurantId"
//               value={restaurantId}
//               onChange={(e) => { setRestaurantId(e.target.value); setZoneId(""); }}
//             >
//               {restaurants.map((r) => (
//                 <option key={r.id} value={r.id}>{r.name} — {r.address}</option>
//               ))}
//             </select>
//           </label>

//           <label>Способ получения
//             <select name="method" value={method} onChange={(e) => setMethod(e.target.value)}>
//               <option>Самовывоз</option>
//               <option>Доставка</option>
//             </select>
//           </label>

//           {method === "Доставка" && (
//             <>
//               <label>Зона доставки
//                 <select name="zoneId" required value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
//                   <option value="">Выберите зону</option>
//                   {zoneList.map((z) => (
//                     <option key={z.id} value={z.id}>
//                       {z.title} — {z.cost} ₽{z.freeFrom !== null ? ` (бесплатно от ${z.freeFrom} ₽)` : ""}
//                     </option>
//                   ))}
//                 </select>
//               </label>
//               <label>Адрес доставки
//                 <input name="address" required minLength={5} placeholder="Улица, дом, квартира" />
//               </label>
//             </>
//           )}

//           <label>Промокод
//             <input
//               name="promo"
//               value={promoInput}
//               onChange={(e) => setPromoInput(e.target.value)}
//               placeholder="Необязательно"
//             />
//           </label>

//           {promos.length > 0 && (
//             <div className="promo-chips">
//               {promos.map((p) => (
//                 <button
//                   type="button"
//                   key={p.code}
//                   className="promo-chip"
//                   onClick={() => setPromoInput(p.code)}
//                   title={describePromo(p)}
//                 >
//                   {p.code} · {describePromo(p)}
//                 </button>
//               ))}
//             </div>
//           )}

//           {promoInput.trim() && !promo && (
//             <p className="error-message">Промокод не найден или недействителен.</p>
//           )}
//           {promo && discount === 0 && (
//             <p className="error-message">Промокод не подходит к блюдам в корзине.</p>
//           )}
//           {promo && discount > 0 && (
//             <p className="success-message">Промокод применён: −{discount} ₽</p>
//           )}

//           <label>Комментарий к заказу
//             <input name="comment" maxLength={1000} placeholder="Необязательно" />
//           </label>

//           <button className="button button-primary full-button" disabled={pending}>
//             {pending ? "Оформляем…" : "Перейти к оплате"}
//           </button>

//           {state.error && <p className="error-message">{state.error}</p>}
//         </form>

//         <aside className="order-summary">
//           <h2>Ваш заказ</h2>
//           {items.map(({ dish, quantity }) => (
//             <div className="summary-row" key={dish.id}>
//               <span>{dish.name} × {quantity}</span>
//               <span>{dish.price * quantity} ₽</span>
//             </div>
//           ))}
//           {discount > 0 && (
//             <div className="summary-row"><span>Скидка</span><span>−{discount} ₽</span></div>
//           )}
//           <div className="summary-row">
//             <span>Доставка</span>
//             <span>{method === "Доставка" ? (zone ? `${deliveryCost} ₽` : "выберите зону") : "—"}</span>
//           </div>
//           <div className="summary-total">
//             <span>Итого</span>
//             <strong>{afterDiscount + deliveryCost} ₽</strong>
//           </div>
//           <p className="summary-note">Итоговую сумму окончательно считает сервер.</p>
//         </aside>
//       </div>
//     </div>
//   );
// }

// // "use client";

// // import Link from "next/link";
// // import { useActionState, useEffect, useState } from "react";
// // import { useRouter } from "next/navigation";
// // import { useCart } from "../cart-context";
// // import { createOrder, type OrderState } from "../actions/orders";
// // import type { Restaurant, Zone } from "@/lib/queries";

// // export default function CheckoutForm({
// //   restaurants,
// //   zones,
// // }: {
// //   restaurants: Restaurant[];
// //   zones: Zone[];
// // }) {
// //   const router = useRouter();
// //   const { items, total, clearCart } = useCart();
// //   const [state, action, pending] = useActionState<OrderState, FormData>(createOrder, {});

// //   const [restaurantId, setRestaurantId] = useState(String(restaurants[0]?.id ?? ""));
// //   const [method, setMethod] = useState("Самовывоз");
// //   const [zoneId, setZoneId] = useState("");
// //   const [isGuest, setIsGuest] = useState<boolean | null>(null);

// //   useEffect(() => {
// //     fetch("/api/auth/me", { cache: "no-store" })
// //       .then((r) => r.json())
// //       .then((d) => setIsGuest(d.user?.kind === "guest"))
// //       .catch(() => setIsGuest(false));
// //   }, []);

// //   useEffect(() => {
// //     if (state.orderId) {
// //       clearCart();
// //       router.push(`/payment/${state.orderId}`);
// //     }
// //     // зависимость только от orderId: clearCart пересоздаётся при каждом рендере
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, [state.orderId]);

// //   const zoneList = zones.filter((z) => String(z.restaurantId) === restaurantId);
// //   const zone = zoneList.find((z) => String(z.id) === zoneId);
// //   const deliveryCost =
// //     method === "Доставка" && zone
// //       ? zone.freeFrom !== null && total >= zone.freeFrom
// //         ? 0
// //         : zone.cost
// //       : 0;

// //   if (items.length === 0 && !state.orderId) {
// //     return (
// //       <div className="page-container empty-cart">
// //         <span className="empty-icon">🛍</span>
// //         <h1>Корзина пуста</h1>
// //         <Link href="/menu" className="button button-primary">Перейти в меню</Link>
// //       </div>
// //     );
// //   }

// //   if (isGuest === false) {
// //     return (
// //       <div className="page-container empty-cart">
// //         <h1>Войдите, чтобы оформить заказ</h1>
// //         <p>Корзина сохранится.</p>
// //         <div className="hero-actions">
// //           <Link href="/login?next=/checkout" className="button button-primary">Войти</Link>
// //           <Link href="/register" className="button button-outline">Регистрация</Link>
// //         </div>
// //       </div>
// //     );
// //   }

// //   return (
// //     <div className="page-container">
// //       <div className="page-heading">
// //         <span className="eyebrow">ОФОРМЛЕНИЕ</span>
// //         <h1>Оформление заказа</h1>
// //       </div>

// //       <div className="cart-layout">
// //         <form className="form-card" action={action}>
// //           <input
// //             type="hidden"
// //             name="items"
// //             value={JSON.stringify(items.map((i) => ({ dishId: i.dish.id, quantity: i.quantity })))}
// //           />

// //           <label>Ресторан
// //             <select
// //               name="restaurantId"
// //               value={restaurantId}
// //               onChange={(e) => { setRestaurantId(e.target.value); setZoneId(""); }}
// //             >
// //               {restaurants.map((r) => (
// //                 <option key={r.id} value={r.id}>{r.name} — {r.address}</option>
// //               ))}
// //             </select>
// //           </label>

// //           <label>Способ получения
// //             <select name="method" value={method} onChange={(e) => setMethod(e.target.value)}>
// //               <option>Самовывоз</option>
// //               <option>Доставка</option>
// //             </select>
// //           </label>

// //           {method === "Доставка" && (
// //             <>
// //               <label>Зона доставки
// //                 <select name="zoneId" required value={zoneId} onChange={(e) => setZoneId(e.target.value)}>
// //                   <option value="">Выберите зону</option>
// //                   {zoneList.map((z) => (
// //                     <option key={z.id} value={z.id}>
// //                       {z.title} — {z.cost} ₽{z.freeFrom !== null ? ` (бесплатно от ${z.freeFrom} ₽)` : ""}
// //                     </option>
// //                   ))}
// //                 </select>
// //               </label>
// //               <label>Адрес доставки
// //                 <input name="address" required minLength={5} placeholder="Улица, дом, квартира" />
// //               </label>
// //             </>
// //           )}

// //           <label>Комментарий к заказу
// //             <input name="comment" maxLength={1000} placeholder="Необязательно" />
// //           </label>

// //           <button className="button button-primary full-button" disabled={pending}>
// //             {pending ? "Оформляем…" : "Перейти к оплате"}
// //           </button>

// //           {state.error && <p className="error-message">{state.error}</p>}
// //         </form>

// //         <aside className="order-summary">
// //           <h2>Ваш заказ</h2>
// //           {items.map(({ dish, quantity }) => (
// //             <div className="summary-row" key={dish.id}>
// //               <span>{dish.name} × {quantity}</span>
// //               <span>{dish.price * quantity} ₽</span>
// //             </div>
// //           ))}
// //           <div className="summary-row">
// //             <span>Доставка</span>
// //             <span>{method === "Доставка" ? (zone ? `${deliveryCost} ₽` : "выберите зону") : "—"}</span>
// //           </div>
// //           <div className="summary-total">
// //             <span>Итого</span>
// //             <strong>{total + deliveryCost} ₽</strong>
// //           </div>
// //           <p className="summary-note">Итоговую сумму окончательно считает сервер.</p>
// //         </aside>
// //       </div>
// //     </div>
// //   );
// // }