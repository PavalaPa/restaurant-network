import { getPool } from "./db";
import type { Dish } from "@/app/data";

const PLACEHOLDER =
  "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=700";

export async function getDishes(): Promise<Dish[]> {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT
      d.DishID       AS id,
      d.Title        AS name,
      d.Composition  AS description,
      c.Title        AS category,
      d.BasePrice    AS price,
      d.Weight       AS weight,
      d.Photo        AS photo
    FROM Dish d
    JOIN DishCategory c ON c.CategoryID = d.CategoryID
    WHERE d.Status = N'Активно'
    ORDER BY c.Title, d.Title
  `);

  return result.recordset.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description ?? "",
    category: r.category,
    price: Number(r.price),
    weight: r.weight ? `${Number(r.weight)} г` : "",
    image: r.photo || PLACEHOLDER,
  }));
}

export type Restaurant = {
  id: number;
  name: string;
  address: string;
  city: string;
};

export async function getRestaurants(): Promise<Restaurant[]> {
  const pool = await getPool();
  const result = await pool.request().query(`
    SELECT RestaurantID AS id, Name AS name, Address AS address, City AS city
    FROM Restaurant
    WHERE Status = N'Активен'
    ORDER BY City, Name
  `);
  return result.recordset;
}

export type Zone = {
  id: number;
  restaurantId: number;
  title: string;
  cost: number;
  freeFrom: number | null;
};

export async function getDeliveryZones(): Promise<Zone[]> {
  const pool = await getPool();
  const r = await pool.request().query(`
    SELECT ZoneID AS id, RestaurantID AS restaurantId, Title AS title,
           DeliveryCost AS cost, FreeFrom AS freeFrom
    FROM DeliveryZone ORDER BY RestaurantID, Title
  `);
  return r.recordset.map((z) => ({
    ...z,
    cost: Number(z.cost),
    freeFrom: z.freeFrom === null ? null : Number(z.freeFrom),
  }));
}