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

  try {
    const pool = await getPool();
    await pool
      .request()
      .input("OrderID", sql.Int, orderId)
      .input("From", sql.NVarChar(30), from)
      .input("To", sql.NVarChar(30), to)
      .input("EmployeeID", sql.Int, staff.id)
      .input("RestaurantID", sql.Int, staff.restaurantId)
      .input("Reason", sql.NVarChar(500), reason)
      .execute("dbo.usp_ChangeOrderStatus");
  } catch (e) {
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
    .input("RestaurantID", sql.Int, staff.restaurantId)
    .input("DishID", sql.Int, dishId)
    .input("Available", sql.Bit, available)
    .execute("dbo.usp_SetDishStop");

  revalidatePath("/admin/stop");
}



// "use server";

// import { revalidatePath } from "next/cache";
// import { getPool, sql } from "@/lib/db";
// import { getStaff } from "@/lib/staff";
// import { ROLES } from "@/lib/roles";
// import { actionsFor } from "@/lib/order-status";

// export async function changeOrderStatus(fd: FormData): Promise<void> {
//   const staff = await getStaff();
//   if (!staff) return;
//   // администратор без привязки к ресторану ничего менять не может
//   if (staff.role === ROLES.manager && staff.restaurantId === null) return;

//   const orderId = Number(fd.get("orderId"));
//   const from = String(fd.get("from") ?? "");
//   const to = String(fd.get("to") ?? "");
//   const reason = String(fd.get("reason") ?? "").trim() || null;

//   if (!actionsFor(staff.role, from).some((a) => a.to === to)) return;

//   const pool = await getPool();
//   const tx = new sql.Transaction(pool);
//   await tx.begin();

//   try {
//     const upd = await new sql.Request(tx)
//       .input("id", sql.Int, orderId)
//       .input("from", sql.NVarChar(30), from)
//       .input("to", sql.NVarChar(30), to)
//       .input("rid", sql.Int, staff.restaurantId)
//       .query(`UPDATE CustomerOrder SET Status = @to
//               WHERE OrderID = @id AND Status = @from
//                 AND (@rid IS NULL OR RestaurantID = @rid)`);

//     if (upd.rowsAffected[0] !== 1) {
//       await tx.rollback(); // статус уже изменили или заказ другого ресторана
//     } else {
//       await new sql.Request(tx)
//         .input("id", sql.Int, orderId)
//         .input("emp", sql.Int, staff.id)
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

// export async function changeReservationStatus(fd: FormData): Promise<void> {
//   const staff = await getStaff();
//   if (!staff || staff.role !== ROLES.manager || staff.restaurantId === null) return;

//   const id = Number(fd.get("reservationId"));
//   const to = String(fd.get("to") ?? "");
//   if (!["Подтверждено", "Отклонено"].includes(to)) return;

//   const pool = await getPool();
//   await pool
//     .request()
//     .input("id", sql.Int, id)
//     .input("to", sql.NVarChar(30), to)
//     .input("rid", sql.Int, staff.restaurantId)
//     .query(`UPDATE Reservation SET Status = @to
//             WHERE ReservationID = @id AND Status = N'Ожидает' AND RestaurantID = @rid`);

//   revalidatePath("/admin");
// }

// export async function setDishStop(fd: FormData): Promise<void> {
//   const staff = await getStaff();
//   if (!staff || staff.role !== ROLES.manager || staff.restaurantId === null) return;

//   const dishId = Number(fd.get("dishId"));
//   const available = fd.get("stop") === "0"; // stop=1 → поставить на стоп

//   const pool = await getPool();
//   await pool
//     .request()
//     .input("r", sql.Int, staff.restaurantId)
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
