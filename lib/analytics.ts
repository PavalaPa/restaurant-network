// lib/analytics.ts
import { getPool, sql } from "./db";

export type Period = { from: string; to: string; restaurantIds: number[] };

const isDate = (s?: string): s is string =>
  !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) &&
  new Date(s).toISOString().startsWith(s);

const iso = (d: Date) => d.toLocaleDateString("sv-SE"); // YYYY-MM-DD

// Период и рестораны из адресной строки; по умолчанию последние 30 дней.
// Пустой список ресторанов = вся сеть.
export function parsePeriod(p: {
  from?: string; to?: string; restaurant?: string | string[];
}): Period {
  const month = new Date();
  month.setDate(month.getDate() - 29);
  let from = isDate(p.from) ? p.from : iso(month);
  let to = isDate(p.to) ? p.to : iso(new Date());
  if (from > to) [from, to] = [to, from];
  const restaurantIds = [...new Set([p.restaurant ?? []].flat().map(Number))]
    .filter((n) => Number.isInteger(n) && n > 0 && n <= 2147483647);
  return { from, to, restaurantIds };
}

export async function getAnalytics({ from, to, restaurantIds }: Period) {
  const where = `
    o.CreatedAt >= CONVERT(date, @from, 23)
    AND o.CreatedAt < DATEADD(day, 1, CONVERT(date, @to, 23))
    AND (@rids IS NULL OR o.RestaurantID IN
      (SELECT CAST(value AS int) FROM STRING_SPLIT(@rids, ',')))`;
  // Продажи: всё, кроме неоплаченных и отменённых
  const sold = `${where} AND o.Status NOT IN (N'Ожидает оплаты', N'Отменён')`;

  const r = await (await getPool())
    .request()
    .input("from", sql.VarChar(10), from)
    .input("to", sql.VarChar(10), to)
    .input("rids", sql.VarChar(sql.MAX), restaurantIds.join(",") || null)
    .query(`
      SELECT COUNT(*) AS orders,
             ISNULL(SUM(o.TotalSum), 0) AS revenue,
             ISNULL(AVG(o.TotalSum), 0) AS avgCheck,
             ISNULL(SUM(o.PromoDiscount), 0) AS discount
      FROM CustomerOrder o WHERE ${sold};

      SELECT COUNT(*) AS cancelled FROM CustomerOrder o
      WHERE ${where} AND o.Status = N'Отменён';

      SELECT CONVERT(char(10), o.CreatedAt, 23) AS day,
             COUNT(*) AS orders, SUM(o.TotalSum) AS revenue
      FROM CustomerOrder o WHERE ${sold}
      GROUP BY CONVERT(char(10), o.CreatedAt, 23) ORDER BY day;

      SELECT d.Title AS title, SUM(i.Quantity) AS quantity,
             SUM(i.Quantity * i.UnitPrice) AS revenue
      FROM CustomerOrder o
      JOIN OrderItem i ON i.OrderID = o.OrderID
      JOIN Dish d ON d.DishID = i.DishID
      WHERE ${sold}
      GROUP BY d.DishID, d.Title ORDER BY quantity DESC;

      SELECT r.Name AS name, r.City AS city,
             COUNT(*) AS orders, SUM(o.TotalSum) AS revenue
      FROM CustomerOrder o
      JOIN Restaurant r ON r.RestaurantID = o.RestaurantID
      WHERE ${sold}
      GROUP BY r.RestaurantID, r.Name, r.City ORDER BY revenue DESC;
    `);

  const sets = r.recordsets as any[];
  return {
    totals: { ...sets[0][0], ...sets[1][0] } as {
      orders: number; revenue: number; avgCheck: number; discount: number; cancelled: number;
    },
    days: sets[2] as { day: string; orders: number; revenue: number }[],
    dishes: sets[3] as { title: string; quantity: number; revenue: number }[],
    restaurants: sets[4] as { name: string; city: string; orders: number; revenue: number }[],
  };
}

export async function getRestaurantOptions() {
  const r = await (await getPool()).request()
    .query(`SELECT RestaurantID AS id, Name AS name FROM Restaurant ORDER BY Name`);
  return r.recordset as { id: number; name: string }[];
}
