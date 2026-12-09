"use server";

import { revalidatePath } from "next/cache";
import { getPool, sql } from "@/lib/db";
import { getSession } from "@/lib/session";
import { canManage } from "@/lib/guards";
import { ORDER_ACTIONS } from "@/lib/order-status";

export async function changeOrderStatus(fd: FormData): Promise<void> {
  const session = await getSession();
  if (!canManage(session)) return;

  const orderId = Number(fd.get("orderId"));
  const from = String(fd.get("from") ?? "");
  const to = String(fd.get("to") ?? "");
  const reason = String(fd.get("reason") ?? "").trim() || null;

  // Разрешены только переходы из таблицы статусов
  if (!ORDER_ACTIONS[from]?.some((a) => a.to === to)) return;

  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();

  try {
    const upd = await new sql.Request(tx)
      .input("id", sql.Int, orderId)
      .input("from", sql.NVarChar(30), from)
      .input("to", sql.NVarChar(30), to)
      .query(`UPDATE CustomerOrder SET Status = @to
              WHERE OrderID = @id AND Status = @from`);

    if (upd.rowsAffected[0] !== 1) {
      await tx.rollback(); // кто-то уже изменил статус
    } else {
      await new sql.Request(tx)
        .input("id", sql.Int, orderId)
        .input("emp", sql.Int, session.id)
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
}