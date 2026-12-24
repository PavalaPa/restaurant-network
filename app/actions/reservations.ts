"use server";

import { getPool, sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export type ReserveState = { error?: string; message?: string };

export async function createReservation(
  _prev: ReserveState,
  fd: FormData
): Promise<ReserveState> {
  const session = await getSession();
  if (!session || session.kind !== "guest")
    return { error: "Войдите в аккаунт гостя, чтобы забронировать столик." };

  const restaurantId = Number(fd.get("restaurantId"));
  const date = String(fd.get("date") ?? "");
  const time = String(fd.get("time") ?? "");
  const guests = Number(fd.get("guests"));

  if (
    !restaurantId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^\d{2}:\d{2}$/.test(time) ||
    !Number.isInteger(guests) ||
    guests < 1 ||
    guests > 8
  )
    return { error: "Проверьте заполнение полей." };

  if (date < new Date().toISOString().slice(0, 10))
    return { error: "Нельзя забронировать столик на прошедшую дату." };

  try {
    const pool = await getPool();
    await pool
      .request()
      .input("g", sql.Int, session.id)
      .input("r", sql.Int, restaurantId)
      .input("d", sql.VarChar(10), date)
      .input("t", sql.VarChar(5), time)
      .input("n", sql.Int, guests)
      .query(`INSERT INTO Reservation (GuestID, RestaurantID, ReserveDate, ReserveTime, GuestsCount)
              VALUES (@g, @r, CAST(@d AS DATE), CAST(@t AS TIME), @n)`);
  } catch (e) {
    // 51001 и 51002 — ошибки из наших триггеров, их можно показать гостю
    if (e instanceof sql.RequestError && (e.number === 51001 || e.number === 51002))
      return { error: e.message };
    console.error(e);
    return { error: "Не удалось забронировать столик. Попробуйте ещё раз." };
  }

  return { message: "Столик забронирован! Статус бронирования — в личном кабинете." };
}


// "use server";

// import { getPool, sql } from "@/lib/db";
// import { getSession } from "@/lib/session";

// export type ReserveState = { error?: string; message?: string };

// export async function createReservation(
//   _prev: ReserveState,
//   fd: FormData
// ): Promise<ReserveState> {
//   const session = await getSession();
//   if (!session || session.kind !== "guest")
//     return { error: "Войдите в аккаунт гостя, чтобы забронировать столик." };

//   const restaurantId = Number(fd.get("restaurantId"));
//   const date = String(fd.get("date") ?? "");
//   const time = String(fd.get("time") ?? "");
//   const guests = Number(fd.get("guests"));

//   if (
//     !restaurantId ||
//     !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
//     !/^\d{2}:\d{2}$/.test(time) ||
//     !Number.isInteger(guests) ||
//     guests < 1 ||
//     guests > 8
//   )
//     return { error: "Проверьте заполнение полей." };

//   if (date < new Date().toISOString().slice(0, 10))
//     return { error: "Нельзя забронировать столик на прошедшую дату." };

//   const pool = await getPool();
//   await pool
//     .request()
//     .input("g", sql.Int, session.id)
//     .input("r", sql.Int, restaurantId)
//     .input("d", sql.VarChar(10), date)
//     .input("t", sql.VarChar(5), time)
//     .input("n", sql.Int, guests)
//     .query(`INSERT INTO Reservation (GuestID, RestaurantID, ReserveDate, ReserveTime, GuestsCount)
//             VALUES (@g, @r, CAST(@d AS DATE), CAST(@t AS TIME), @n)`);

//   return { message: "Столик забронирован! Статус бронирования — в личном кабинете." };
// }