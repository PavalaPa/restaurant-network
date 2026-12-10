import { getPool, sql } from "./db";
import type { Promo } from "./promo-format";

export type OrderView = {
  id: number;
  status: string;
  method: string;
  address: string | null;
  comment: string | null;
  itemsSum: number;
  deliveryCost: number;
  total: number;
  createdAt: string;
  restaurant: string;
  guest: string;
  phone: string;
  payMethod: string | null;
  payStatus: string | null;
  items: { title: string; quantity: number; price: number }[];
};

// DATETIME2 драйвер отдаёт как UTC, поэтому и форматируем в UTC: время будет как в БД
const fmtDateTime = (d: Date) =>
  new Date(d).toLocaleString("ru-RU", { timeZone: "UTC", dateStyle: "short", timeStyle: "short" });
const fmtDate = (d: Date) =>
  new Date(d).toISOString().slice(0, 10).split("-").reverse().join(".");

async function loadOrders(
  where: string,
  bind: (r: sql.Request) => void,
  orderBy = "o.OrderID DESC"
): Promise<OrderView[]> {
  const pool = await getPool();
  const req = pool.request();
  bind(req);

  const orders = (
    await req.query(`
      SELECT TOP 100
        o.OrderID AS id, o.Status AS status, o.ReceiveMethod AS method,
        o.DeliveryAddress AS address, o.Comment AS comment,
        o.ItemsSum AS itemsSum, o.DeliveryCost AS deliveryCost, o.TotalSum AS total,
        o.CreatedAt AS createdAt, r.Name AS restaurant,
        g.Name AS guest, g.Phone AS phone,
        p.Method AS payMethod, p.Status AS payStatus
      FROM CustomerOrder o
      JOIN Restaurant r ON r.RestaurantID = o.RestaurantID
      JOIN Guest g ON g.GuestID = o.GuestID
      OUTER APPLY (
        SELECT TOP 1 Method, Status FROM Payment
        WHERE OrderID = o.OrderID AND OperationType = N'Оплата'
        ORDER BY PayID DESC
      ) p
      WHERE ${where}
      ORDER BY ${orderBy}
    `)
  ).recordset;

  if (!orders.length) return [];

  const ids = orders.map((o) => Number(o.id)).join(","); // числа из БД, подстановка безопасна
  const items = (
    await pool.request().query(`
      SELECT i.OrderID AS orderId, d.Title AS title,
             i.Quantity AS quantity, i.UnitPrice AS price
      FROM OrderItem i JOIN Dish d ON d.DishID = i.DishID
      WHERE i.OrderID IN (${ids})
    `)
  ).recordset;

  return orders.map((o) => ({
    ...o,
    itemsSum: Number(o.itemsSum),
    deliveryCost: Number(o.deliveryCost),
    total: Number(o.total),
    createdAt: fmtDateTime(o.createdAt),
    items: items
      .filter((i) => i.orderId === o.id)
      .map((i) => ({ title: i.title, quantity: i.quantity, price: Number(i.price) })),
  }));
}

// ---------- гость ----------

export const getGuestOrders = (guestId: number) =>
  loadOrders("o.GuestID = @g", (r) => r.input("g", sql.Int, guestId));

export async function getGuestOrder(orderId: number, guestId: number) {
  const [order] = await loadOrders("o.OrderID = @id AND o.GuestID = @g", (r) => {
    r.input("id", sql.Int, orderId);
    r.input("g", sql.Int, guestId);
  });
  return order ?? null;
}

export async function getGuest(guestId: number) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("id", sql.Int, guestId)
    .query(`SELECT Name AS name, Email AS email, Phone AS phone, Login AS login
            FROM Guest WHERE GuestID = @id`);
  return r.recordset[0] as { name: string; email: string | null; phone: string; login: string };
}

export async function getGuestReservations(guestId: number) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("id", sql.Int, guestId)
    .query(`
      SELECT TOP 20 v.ReservationID AS id, rt.Name AS restaurant,
             v.ReserveDate AS date, v.ReserveTime AS time,
             v.GuestsCount AS guests, v.Status AS status
      FROM Reservation v JOIN Restaurant rt ON rt.RestaurantID = v.RestaurantID
      WHERE v.GuestID = @id
      ORDER BY v.ReserveDate DESC, v.ReserveTime DESC
    `);
  return r.recordset.map((x) => ({
    id: x.id as number,
    restaurant: x.restaurant as string,
    date: fmtDate(x.date),
    time: (x.time as Date).toISOString().slice(11, 16),
    guests: x.guests as number,
    status: x.status as string,
  }));
}

export async function getActivePromos(guestId: number): Promise<Promo[]> {
  const pool = await getPool();
  const r = await pool.request().input("g", sql.Int, guestId).query(`
    SELECT p.Code AS code, p.DiscountType AS type, p.DiscountValue AS value, p.ValidTo AS validTo,
      (SELECT STRING_AGG(c.Title, N'|')
         FROM PromoCategory pc JOIN DishCategory c ON c.CategoryID = pc.CategoryID
         WHERE pc.PromoID = p.PromoID) AS cats
    FROM PromoCode p
    WHERE p.Status = N'Активен'
      AND SYSDATETIME() BETWEEN p.ValidFrom AND p.ValidTo
      AND NOT EXISTS (
        SELECT 1 FROM CustomerOrder o
        WHERE o.GuestID = @g AND o.PromoID = p.PromoID AND o.Status <> N'Отменён'
      )
    ORDER BY p.ValidTo
  `);
  return r.recordset.map((p) => ({
    code: p.code,
    type: p.type,
    value: Number(p.value),
    validTo: fmtDate(p.validTo),
    categories: p.cats ? String(p.cats).split("|") : [],
  }));
}
// export async function getActivePromos(): Promise<Promo[]> {
//   const pool = await getPool();
//   const r = await pool.request().query(`
//     SELECT p.Code AS code, p.DiscountType AS type, p.DiscountValue AS value, p.ValidTo AS validTo,
//       (SELECT STRING_AGG(c.Title, N'|')
//          FROM PromoCategory pc JOIN DishCategory c ON c.CategoryID = pc.CategoryID
//          WHERE pc.PromoID = p.PromoID) AS cats
//     FROM PromoCode p
//     WHERE p.Status = N'Активен' AND SYSDATETIME() BETWEEN p.ValidFrom AND p.ValidTo
//     ORDER BY p.ValidTo
//   `);
//   return r.recordset.map((p) => ({
//     code: p.code,
//     type: p.type,
//     value: Number(p.value),
//     validTo: fmtDate(p.validTo),
//     categories: p.cats ? String(p.cats).split("|") : [],
//   }));
// }

// ---------- сотрудники (rid = ресторан сотрудника, null = все) ----------

export const getAdminOrders = (rid: number | null) =>
  loadOrders(
    `o.Status <> N'Ожидает оплаты' AND (@rid IS NULL OR o.RestaurantID = @rid)`,
    (r) => r.input("rid", sql.Int, rid)
  );

// очередь кухни: старые заказы первыми
export const getKitchenOrders = (rid: number | null) =>
  loadOrders(
    `o.Status IN (N'Подтверждён', N'Готовится') AND (@rid IS NULL OR o.RestaurantID = @rid)`,
    (r) => r.input("rid", sql.Int, rid),
    "o.OrderID ASC"
  );

export async function getAdminReservations(rid: number | null) {
  const pool = await getPool();
  const r = await pool.request().input("rid", sql.Int, rid).query(`
    SELECT TOP 100 v.ReservationID AS id, g.Name AS guest, g.Phone AS phone,
           rt.Name AS restaurant, v.ReserveDate AS date, v.ReserveTime AS time,
           v.GuestsCount AS guests, v.Status AS status
    FROM Reservation v
    JOIN Guest g ON g.GuestID = v.GuestID
    JOIN Restaurant rt ON rt.RestaurantID = v.RestaurantID
    WHERE (@rid IS NULL OR v.RestaurantID = @rid)
      AND (v.Status = N'Ожидает' OR v.ReserveDate >= CAST(SYSDATETIME() AS DATE))
    ORDER BY CASE WHEN v.Status = N'Ожидает' THEN 0 ELSE 1 END, v.ReserveDate, v.ReserveTime
  `);
  return r.recordset.map((x) => ({
    id: x.id as number,
    guest: x.guest as string,
    phone: x.phone as string,
    restaurant: x.restaurant as string,
    date: fmtDate(x.date),
    time: (x.time as Date).toISOString().slice(11, 16),
    guests: x.guests as number,
    status: x.status as string,
  }));
}

export async function getAdminStats(rid: number | null) {
  const pool = await getPool();
  const r = await pool.request().input("rid", sql.Int, rid).query(`
    SELECT
      (SELECT COUNT(*) FROM CustomerOrder
         WHERE Status = N'Новый' AND (@rid IS NULL OR RestaurantID = @rid)) AS newOrders,
      (SELECT COUNT(*) FROM CustomerOrder
         WHERE Status IN (N'Подтверждён', N'Готовится', N'Готов')
           AND (@rid IS NULL OR RestaurantID = @rid)) AS inProgress,
      (SELECT COUNT(*) FROM Reservation
         WHERE Status = N'Ожидает' AND (@rid IS NULL OR RestaurantID = @rid)) AS pendingReservations,
      (SELECT COUNT(*) FROM Reservation
         WHERE ReserveDate = CAST(SYSDATETIME() AS DATE) AND Status <> N'Отклонено'
           AND (@rid IS NULL OR RestaurantID = @rid)) AS reservationsToday,
      (SELECT ISNULL(SUM(TotalSum), 0) FROM CustomerOrder
         WHERE CAST(CreatedAt AS DATE) = CAST(SYSDATETIME() AS DATE)
           AND Status NOT IN (N'Ожидает оплаты', N'Отменён')
           AND (@rid IS NULL OR RestaurantID = @rid)) AS revenueToday
  `);
  const s = r.recordset[0];
  return {
    newOrders: Number(s.newOrders),
    inProgress: Number(s.inProgress),
    pendingReservations: Number(s.pendingReservations),
    reservationsToday: Number(s.reservationsToday),
    revenueToday: Number(s.revenueToday),
  };
}

export async function getRestaurantDishes(restaurantId: number) {
  const pool = await getPool();
  const r = await pool.request().input("r", sql.Int, restaurantId).query(`
    SELECT d.DishID AS id, d.Title AS title, c.Title AS category,
           ISNULL(rd.Availability, 1) AS available
    FROM Dish d
    JOIN DishCategory c ON c.CategoryID = d.CategoryID
    LEFT JOIN RestaurantDish rd ON rd.DishID = d.DishID AND rd.RestaurantID = @r
    WHERE d.Status = N'Активно'
    ORDER BY c.Title, d.Title
  `);
  return r.recordset.map((x) => ({
    id: x.id as number,
    title: x.title as string,
    category: x.category as string,
    available: !!x.available,
  }));
}

// import { getPool, sql } from "./db";

// export type OrderView = {
//   id: number;
//   status: string;
//   method: string;
//   address: string | null;
//   comment: string | null;
//   itemsSum: number;
//   deliveryCost: number;
//   total: number;
//   createdAt: string;
//   restaurant: string;
//   guest: string;
//   phone: string;
//   payMethod: string | null;
//   payStatus: string | null;
//   items: { title: string; quantity: number; price: number }[];
// };

// // DATETIME2 драйвер отдаёт как UTC, поэтому и форматируем в UTC: время будет таким же, как в БД
// const fmtDateTime = (d: Date) =>
//   new Date(d).toLocaleString("ru-RU", {
//     timeZone: "UTC",
//     dateStyle: "short",
//     timeStyle: "short",
//   });

// async function loadOrders(
//   where: string,
//   bind: (r: sql.Request) => void
// ): Promise<OrderView[]> {
//   const pool = await getPool();
//   const req = pool.request();
//   bind(req);

//   const orders = (
//     await req.query(`
//       SELECT TOP 100
//         o.OrderID AS id, o.Status AS status, o.ReceiveMethod AS method,
//         o.DeliveryAddress AS address, o.Comment AS comment,
//         o.ItemsSum AS itemsSum, o.DeliveryCost AS deliveryCost, o.TotalSum AS total,
//         o.CreatedAt AS createdAt, r.Name AS restaurant,
//         g.Name AS guest, g.Phone AS phone,
//         p.Method AS payMethod, p.Status AS payStatus
//       FROM CustomerOrder o
//       JOIN Restaurant r ON r.RestaurantID = o.RestaurantID
//       JOIN Guest g ON g.GuestID = o.GuestID
//       OUTER APPLY (
//         SELECT TOP 1 Method, Status FROM Payment
//         WHERE OrderID = o.OrderID AND OperationType = N'Оплата'
//         ORDER BY PayID DESC
//       ) p
//       WHERE ${where}
//       ORDER BY o.OrderID DESC
//     `)
//   ).recordset;

//   if (!orders.length) return [];

//   const ids = orders.map((o) => Number(o.id)).join(","); // числа из БД, подстановка безопасна
//   const items = (
//     await pool.request().query(`
//       SELECT i.OrderID AS orderId, d.Title AS title,
//              i.Quantity AS quantity, i.UnitPrice AS price
//       FROM OrderItem i JOIN Dish d ON d.DishID = i.DishID
//       WHERE i.OrderID IN (${ids})
//     `)
//   ).recordset;

//   return orders.map((o) => ({
//     ...o,
//     itemsSum: Number(o.itemsSum),
//     deliveryCost: Number(o.deliveryCost),
//     total: Number(o.total),
//     createdAt: fmtDateTime(o.createdAt),
//     items: items
//       .filter((i) => i.orderId === o.id)
//       .map((i) => ({ title: i.title, quantity: i.quantity, price: Number(i.price) })),
//   }));
// }

// export const getGuestOrders = (guestId: number) =>
//   loadOrders("o.GuestID = @g", (r) => r.input("g", sql.Int, guestId));

// export async function getGuestOrder(orderId: number, guestId: number) {
//   const [order] = await loadOrders("o.OrderID = @id AND o.GuestID = @g", (r) => {
//     r.input("id", sql.Int, orderId);
//     r.input("g", sql.Int, guestId);
//   });
//   return order ?? null;
// }

// // Админ не видит заказы, которые гость ещё не оплатил
// export const getAdminOrders = () =>
//   loadOrders("o.Status <> N'Ожидает оплаты'", () => {});

// export async function getAdminStats() {
//   const pool = await getPool();
//   const r = await pool.request().query(`
//     SELECT
//       (SELECT COUNT(*) FROM CustomerOrder WHERE Status = N'Новый') AS newOrders,
//       (SELECT COUNT(*) FROM CustomerOrder
//          WHERE Status IN (N'Подтверждён', N'Готовится', N'Готов')) AS inProgress,
//       (SELECT COUNT(*) FROM Reservation
//          WHERE ReserveDate = CAST(SYSDATETIME() AS DATE)) AS reservationsToday,
//       (SELECT ISNULL(SUM(TotalSum), 0) FROM CustomerOrder
//          WHERE CAST(CreatedAt AS DATE) = CAST(SYSDATETIME() AS DATE)
//            AND Status NOT IN (N'Ожидает оплаты', N'Отменён')) AS revenueToday
//   `);
//   const s = r.recordset[0];
//   return {
//     newOrders: Number(s.newOrders),
//     inProgress: Number(s.inProgress),
//     reservationsToday: Number(s.reservationsToday),
//     revenueToday: Number(s.revenueToday),
//   };
// }

// export async function getGuest(guestId: number) {
//   const pool = await getPool();
//   const r = await pool
//     .request()
//     .input("id", sql.Int, guestId)
//     .query(`SELECT Name AS name, Email AS email, Phone AS phone, Login AS login
//             FROM Guest WHERE GuestID = @id`);
//   return r.recordset[0] as {
//     name: string; email: string | null; phone: string; login: string;
//   };
// }

// export async function getGuestReservations(guestId: number) {
//   const pool = await getPool();
//   const r = await pool
//     .request()
//     .input("id", sql.Int, guestId)
//     .query(`
//       SELECT TOP 20 v.ReservationID AS id, rt.Name AS restaurant,
//              v.ReserveDate AS date, v.ReserveTime AS time,
//              v.GuestsCount AS guests, v.Status AS status
//       FROM Reservation v JOIN Restaurant rt ON rt.RestaurantID = v.RestaurantID
//       WHERE v.GuestID = @id
//       ORDER BY v.ReserveDate DESC, v.ReserveTime DESC
//     `);
//   return r.recordset.map((x) => ({
//     id: x.id as number,
//     restaurant: x.restaurant as string,
//     date: (x.date as Date).toISOString().slice(0, 10).split("-").reverse().join("."),
//     time: (x.time as Date).toISOString().slice(11, 16),
//     guests: x.guests as number,
//     status: x.status as string,
//   }));
// }