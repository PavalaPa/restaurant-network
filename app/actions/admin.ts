"use server";

import { revalidatePath } from "next/cache";
import { getPool, sql } from "@/lib/db";
import { getStaff } from "@/lib/staff";
import { ROLES } from "@/lib/roles";
import { actionsFor } from "@/lib/order-status";

export async function changeOrderStatus(fd: FormData): Promise<void> {
  const staff = await getStaff();
  if (!staff) return;
  // администратор без привязки к ресторану ничего менять не может
  if (staff.role === ROLES.manager && staff.restaurantId === null) return;

  const orderId = Number(fd.get("orderId"));
  const from = String(fd.get("from") ?? "");
  const to = String(fd.get("to") ?? "");
  const reason = String(fd.get("reason") ?? "").trim() || null;

  if (!actionsFor(staff.role, from).some((a) => a.to === to)) return;

  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();

  try {
    const upd = await new sql.Request(tx)
      .input("id", sql.Int, orderId)
      .input("from", sql.NVarChar(30), from)
      .input("to", sql.NVarChar(30), to)
      .input("rid", sql.Int, staff.restaurantId)
      .query(`UPDATE CustomerOrder SET Status = @to
              WHERE OrderID = @id AND Status = @from
                AND (@rid IS NULL OR RestaurantID = @rid)`);

    if (upd.rowsAffected[0] !== 1) {
      await tx.rollback(); // статус уже изменили или заказ другого ресторана
    } else {
      await new sql.Request(tx)
        .input("id", sql.Int, orderId)
        .input("emp", sql.Int, staff.id)
        .input("to", sql.NVarChar(30), to)
        .input("reason", sql.NVarChar(500), reason)
        .query(`INSERT INTO OrderStatusHistory (OrderID, EmployeeID, Status, Reason)
                VALUES (@id, @emp, @to, @reason)`);
      await tx.commit();
    }
  } catch (e) {
    await tx.rollback().catch(() => {});
    console.error(e);
  }

  revalidatePath("/admin");
  revalidatePath("/kitchen");
}

export async function changeReservationStatus(fd: FormData): Promise<void> {
  const staff = await getStaff();
  if (!staff || staff.role !== ROLES.manager || staff.restaurantId === null) return;

  const id = Number(fd.get("reservationId"));
  const to = String(fd.get("to") ?? "");
  if (!["Подтверждено", "Отклонено"].includes(to)) return;

  const pool = await getPool();
  await pool
    .request()
    .input("id", sql.Int, id)
    .input("to", sql.NVarChar(30), to)
    .input("rid", sql.Int, staff.restaurantId)
    .query(`UPDATE Reservation SET Status = @to
            WHERE ReservationID = @id AND Status = N'Ожидает' AND RestaurantID = @rid`);

  revalidatePath("/admin");
}

export async function setDishStop(fd: FormData): Promise<void> {
  const staff = await getStaff();
  if (!staff || staff.role !== ROLES.manager || staff.restaurantId === null) return;

  const dishId = Number(fd.get("dishId"));
  const available = fd.get("stop") === "0"; // stop=1 → поставить на стоп

  const pool = await getPool();
  await pool
    .request()
    .input("r", sql.Int, staff.restaurantId)
    .input("d", sql.Int, dishId)
    .input("a", sql.Bit, available)
    .query(`
      MERGE RestaurantDish AS t
      USING (SELECT @r AS RestaurantID, DishID, BasePrice FROM Dish WHERE DishID = @d) AS s
        ON t.RestaurantID = s.RestaurantID AND t.DishID = s.DishID
      WHEN MATCHED THEN UPDATE SET Availability = @a
      WHEN NOT MATCHED THEN
        INSERT (RestaurantID, DishID, Price, Availability)
        VALUES (s.RestaurantID, s.DishID, s.BasePrice, @a);
    `);

  revalidatePath("/admin/stop");
}
// "use server";

// import { revalidatePath } from "next/cache";
// import { getPool, sql } from "@/lib/db";
// import { getSession } from "@/lib/session";
// import { ROLES } from "@/lib/roles";
// import { actionsFor } from "@/lib/order-status";

// // Смена статуса заказа: администратор подтверждает и выдаёт, повар готовит
// export async function changeOrderStatus(fd: FormData): Promise<void> {
//   const session = await getSession();
//   if (!session || session.kind !== "employee") return;

//   const orderId = Number(fd.get("orderId"));
//   const from = String(fd.get("from") ?? "");
//   const to = String(fd.get("to") ?? "");
//   const reason = String(fd.get("reason") ?? "").trim() || null;

//   // допустимы только переходы, разрешённые именно этой роли
//   if (!actionsFor(session.role, from).some((a) => a.to === to)) return;

//   const pool = await getPool();
//   const tx = new sql.Transaction(pool);
//   await tx.begin();

//   try {
//     const upd = await new sql.Request(tx)
//       .input("id", sql.Int, orderId)
//       .input("from", sql.NVarChar(30), from)
//       .input("to", sql.NVarChar(30), to)
//       .input("rid", sql.Int, session.restaurantId ?? null)
//       .query(`UPDATE CustomerOrder SET Status = @to
//               WHERE OrderID = @id AND Status = @from
//                 AND (@rid IS NULL OR RestaurantID = @rid)`);

//     if (upd.rowsAffected[0] !== 1) {
//       await tx.rollback(); // статус уже изменили или заказ другого ресторана
//     } else {
//       await new sql.Request(tx)
//         .input("id", sql.Int, orderId)
//         .input("emp", sql.Int, session.id)
//         .input("to", sql.NVarChar(30), to)
//         .input("reason", sql.NVarChar(500), reason)
//         .query(`INSERT INTO OrderStatusHistory (OrderID, EmployeeID, Status, Reason)
//                 VALUES (@id, @emp, @to, @reason)`);
//       await tx.commit();
//     }
//   } catch (e) {
//     await tx.rollback().catch(() => {});
//     console.error(e);
//   }

//   revalidatePath("/admin");
//   revalidatePath("/kitchen");
// }

// // Подтверждение или отклонение брони (только администратор ресторана)
// export async function changeReservationStatus(fd: FormData): Promise<void> {
//   const session = await getSession();
//   if (!session || session.kind !== "employee" || session.role !== ROLES.manager) return;

//   const id = Number(fd.get("reservationId"));
//   const to = String(fd.get("to") ?? "");
//   if (!["Подтверждено", "Отклонено"].includes(to)) return;

//   const pool = await getPool();
//   await pool
//     .request()
//     .input("id", sql.Int, id)
//     .input("to", sql.NVarChar(30), to)
//     .input("rid", sql.Int, session.restaurantId ?? null)
//     .query(`UPDATE Reservation SET Status = @to
//             WHERE ReservationID = @id AND Status = N'Ожидает'
//               AND (@rid IS NULL OR RestaurantID = @rid)`);

//   revalidatePath("/admin");
// }

// // Стоп-лист ресторана (только администратор ресторана)
// export async function setDishStop(fd: FormData): Promise<void> {
//   const session = await getSession();
//   if (
//     !session ||
//     session.kind !== "employee" ||
//     session.role !== ROLES.manager ||
//     !session.restaurantId
//   )
//     return;

//   const dishId = Number(fd.get("dishId"));
//   const available = fd.get("stop") === "0"; // stop=1 → поставить на стоп

//   const pool = await getPool();
//   await pool
//     .request()
//     .input("r", sql.Int, session.restaurantId)
//     .input("d", sql.Int, dishId)
//     .input("a", sql.Bit, available)
//     .query(`
//       MERGE RestaurantDish AS t
//       USING (SELECT @r AS RestaurantID, DishID, BasePrice FROM Dish WHERE DishID = @d) AS s
//         ON t.RestaurantID = s.RestaurantID AND t.DishID = s.DishID
//       WHEN MATCHED THEN UPDATE SET Availability = @a
//       WHEN NOT MATCHED THEN
//         INSERT (RestaurantID, DishID, Price, Availability)
//         VALUES (s.RestaurantID, s.DishID, s.BasePrice, @a);
//     `);

//   revalidatePath("/admin/stop");
// }
// // "use server";

// // import { revalidatePath } from "next/cache";
// // import { getPool, sql } from "@/lib/db";
// // import { getSession } from "@/lib/session";
// // import { canManage } from "@/lib/guards";
// // import { ORDER_ACTIONS } from "@/lib/order-status";

// // export async function changeOrderStatus(fd: FormData): Promise<void> {
// //   const session = await getSession();
// //   if (!canManage(session)) return;

// //   const orderId = Number(fd.get("orderId"));
// //   const from = String(fd.get("from") ?? "");
// //   const to = String(fd.get("to") ?? "");
// //   const reason = String(fd.get("reason") ?? "").trim() || null;

// //   // Разрешены только переходы из таблицы статусов
// //   if (!ORDER_ACTIONS[from]?.some((a) => a.to === to)) return;

// //   const pool = await getPool();
// //   const tx = new sql.Transaction(pool);
// //   await tx.begin();

// //   try {
// //     const upd = await new sql.Request(tx)
// //       .input("id", sql.Int, orderId)
// //       .input("from", sql.NVarChar(30), from)
// //       .input("to", sql.NVarChar(30), to)
// //       .query(`UPDATE CustomerOrder SET Status = @to
// //               WHERE OrderID = @id AND Status = @from`);

// //     if (upd.rowsAffected[0] !== 1) {
// //       await tx.rollback(); // кто-то уже изменил статус
// //     } else {
// //       await new sql.Request(tx)
// //         .input("id", sql.Int, orderId)
// //         .input("emp", sql.Int, session.id)
// //         .input("to", sql.NVarChar(30), to)
// //         .input("reason", sql.NVarChar(500), reason)
// //         .query(`INSERT INTO OrderStatusHistory (OrderID, EmployeeID, Status, Reason)
// //                 VALUES (@id, @emp, @to, @reason)`);
// //       await tx.commit();
// //     }
// //   } catch (e) {
// //     await tx.rollback().catch(() => {});
// //     console.error(e);
// //   }

// //   revalidatePath("/admin");
// // }