"use client";

import Link from "next/link";
import { useActionState } from "react";
import { createReservation, type ReserveState } from "../actions/reservations";
import type { Restaurant } from "@/lib/queries";

const TIMES = ["12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00", "21:00"];

export default function ReservationForm({ restaurants }: { restaurants: Restaurant[] }) {
  const [state, action, pending] = useActionState<ReserveState, FormData>(createReservation, {});

  return (
    <div className="page-container narrow-container">
      <div className="page-heading">
        <span className="eyebrow">ВАШ ОСОБЕННЫЙ ВЕЧЕР</span>
        <h1>Бронирование столика</h1>
        <p>Выберите ресторан, дату и удобное время.</p>
      </div>

      <form className="form-card" action={action}>
        <label>Ресторан
          <select name="restaurantId">
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>{r.name} — {r.address}</option>
            ))}
          </select>
        </label>

        <div className="form-row">
          <label>Дата
            <input type="date" name="date" required />
          </label>
          <label>Время
            <select name="time" defaultValue="18:00">
              {TIMES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>

        <label>Количество гостей
          <select name="guests" defaultValue="2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>

        <button className="button button-primary full-button" disabled={pending}>
          {pending ? "Отправляем…" : "Забронировать"}
        </button>

        {state.message && <p className="success-message">{state.message}</p>}
        {state.error && (
          <p className="error-message">
            {state.error} <Link href="/login?next=/reservations">Войти</Link>
          </p>
        )}
      </form>
    </div>
  );
}
// "use client";

// import { useState, useEffect } from "react";
// import type { Restaurant } from "@/lib/queries";

// export default function ReservationForm({ restaurants }: { restaurants: Restaurant[] }) {
//   const [restaurant, setRestaurant] = useState(String(restaurants[0]?.id ?? ""));
//   const [date, setDate] = useState("");
//   const [time, setTime] = useState("18:00");
//   const [guests, setGuests] = useState("2");
//   const [message, setMessage] = useState("");

//   const [minDate, setMinDate] = useState("");

//   useEffect(() => {
//     setMinDate(new Date().toISOString().split("T")[0]);
//   }, []);

//   function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
//     e.preventDefault();
//     setMessage(
//       "Данные заполнены! После подключения сервера здесь будет подтверждение бронирования."
//     );
//   }

//   return (
//     <div className="page-container narrow-container">
//       <div className="page-heading">
//         <span className="eyebrow">ВАШ ОСОБЕННЫЙ ВЕЧЕР</span>
//         <h1>Бронирование столика</h1>
//         <p>Выберите ресторан, дату и удобное время.</p>
//       </div>

//       <form className="form-card" onSubmit={handleSubmit}>
//         <label>
//           Ресторан
//           <select
//             value={restaurant}
//             onChange={(e) => setRestaurant(e.target.value)}
//           >
//             {restaurants.map((item) => (
//               <option key={item.id} value={item.id}>
//                 {item.name} — {item.address}
//               </option>
//             ))}
//           </select>
//         </label>

//         <div className="form-row">
//           <label>
//             Дата
//             <input
//               type="date"
//               required
//               min={minDate}
//               value={date}
//               onChange={(e) => setDate(e.target.value)}
//             />
//           </label>

//           <label>
//             Время
//             <select
//               value={time}
//               onChange={(e) => setTime(e.target.value)}
//             >
//               {["12:00", "13:00", "14:00", "15:00", "16:00",
//                 "17:00", "18:00", "19:00", "20:00", "21:00"].map((t) => (
//                 <option key={t}>{t}</option>
//               ))}
//             </select>
//           </label>
//         </div>

//         <label>
//           Количество гостей
//           <select
//             value={guests}
//             onChange={(e) => setGuests(e.target.value)}
//           >
//             {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
//               <option key={n} value={n}>{n}</option>
//             ))}
//           </select>
//         </label>

//         <button className="button button-primary full-button" type="submit">
//           Забронировать
//         </button>

//         {message && <p className="success-message">{message}</p>}
//       </form>
//     </div>
//   );
// }
