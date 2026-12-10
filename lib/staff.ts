import { getPool, sql } from "./db";
import { getSession, type Session } from "./session";

export type Staff = {
  id: number;
  name: string;
  role: string;
  restaurantId: number | null;
  restaurantName: string | null;
};

// Актуальные роль и ресторан сотрудника из БД. null — не сотрудник или учётная запись неактивна
export async function getStaff(session?: Session | null): Promise<Staff | null> {
  const s = session ?? (await getSession());
  if (!s || s.kind !== "employee") return null;

  const r = await (await getPool())
    .request()
    .input("id", sql.Int, s.id)
    .query(`
      SELECT e.Name AS name, e.Lastname AS lastname, e.Role AS role,
             e.RestaurantID AS restaurantId, e.Status AS status, r.Name AS restaurantName
      FROM Employee e
      LEFT JOIN Restaurant r ON r.RestaurantID = e.RestaurantID
      WHERE e.EmployeeID = @id
    `);

  const e = r.recordset[0];
  if (!e || e.status !== "Активен") return null;

  return {
    id: s.id,
    name: `${e.name} ${e.lastname}`,
    role: e.role,
    restaurantId: e.restaurantId ?? null,
    restaurantName: e.restaurantName ?? null,
  };
}