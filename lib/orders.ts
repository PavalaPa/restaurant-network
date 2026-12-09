import { getPool, sql } from "./db";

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

// DATETIME2 драйвер отдаёт как UTC, поэтому и форматируем в UTC: время будет таким же, как в БД
const fmtDateTime = (d: Date) =>
  new Date(d).toLocaleString("ru-RU", {
    timeZone: "UTC",
    dateStyle: "short",
    timeStyle: "short",
  });

async function loadOrders(
  where: string,
  bind: (r: sql.Request) => void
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
      ORDER BY o.OrderID DESC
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

export const getGuestOrders = (guestId: number) =>
  loadOrders("o.GuestID = @g", (r) => r.input("g", sql.Int, guestId));

export async function getGuestOrder(orderId: number, guestId: number) {
  const [order] = await loadOrders("o.OrderID = @id AND o.GuestID = @g", (r) => {
    r.input("id", sql.Int, orderId);
    r.input("g", sql.Int, guestId);
  });
  return order ?? null;
}

// Админ не видит заказы, которые гость ещё не оплатил
export const getAdminOrders = () =>
  loadOrders("o.Status <> N'Ожидает оплаты'", () => {});

export async function getAdminStats() {
  const pool = await getPool();
  const r = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM CustomerOrder WHERE Status = N'Новый') AS newOrders,
      (SELECT COUNT(*) FROM CustomerOrder
         WHERE Status IN (N'Подтверждён', N'Готовится', N'Готов')) AS inProgress,
      (SELECT COUNT(*) FROM Reservation
         WHERE ReserveDate = CAST(SYSDATETIME() AS DATE)) AS reservationsToday,
      (SELECT ISNULL(SUM(TotalSum), 0) FROM CustomerOrder
         WHERE CAST(CreatedAt AS DATE) = CAST(SYSDATETIME() AS DATE)
           AND Status NOT IN (N'Ожидает оплаты', N'Отменён')) AS revenueToday
  `);
  const s = r.recordset[0];
  return {
    newOrders: Number(s.newOrders),
    inProgress: Number(s.inProgress),
    reservationsToday: Number(s.reservationsToday),
    revenueToday: Number(s.revenueToday),
  };
}

export async function getGuest(guestId: number) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input("id", sql.Int, guestId)
    .query(`SELECT Name AS name, Email AS email, Phone AS phone, Login AS login
            FROM Guest WHERE GuestID = @id`);
  return r.recordset[0] as {
    name: string; email: string | null; phone: string; login: string;
  };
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
    date: (x.date as Date).toISOString().slice(0, 10).split("-").reverse().join("."),
    time: (x.time as Date).toISOString().slice(11, 16),
    guests: x.guests as number,
    status: x.status as string,
  }));
}