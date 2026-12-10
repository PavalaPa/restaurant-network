"use server";

import { redirect } from "next/navigation";
import { randomUUID } from "crypto";
import { getPool, sql } from "@/lib/db";
import { getSession } from "@/lib/session";
import { DELIVERY_COST } from "@/lib/delivery";

class UserError extends Error {}

export type OrderState = { error?: string; orderId?: number };
export type PayState = { error?: string };

function bindIds(req: sql.Request, ids: number[]) {
  ids.forEach((id, i) => req.input(`d${i}`, sql.Int, id));
  return ids.map((_, i) => `@d${i}`).join(",");
}

export async function createOrder(
  _prev: OrderState,
  fd: FormData
): Promise<OrderState> {
  const session = await getSession();
  if (!session || session.kind !== "guest")
    return { error: "Войдите в аккаунт гостя, чтобы оформить заказ." };

  const restaurantId = Number(fd.get("restaurantId"));
  const method = String(fd.get("method") ?? "");
  const address = String(fd.get("address") ?? "").trim();
  const comment = String(fd.get("comment") ?? "").trim() || null;
  const promoCode = String(fd.get("promo") ?? "").trim();

  let cart: { dishId: number; quantity: number }[] = [];
  try {
    cart = JSON.parse(String(fd.get("items") ?? "[]"));
  } catch {
    return { error: "Некорректная корзина." };
  }

  if (!restaurantId) return { error: "Выберите ресторан." };
  if (!["Доставка", "Самовывоз"].includes(method))
    return { error: "Выберите способ получения." };
  if (
    !Array.isArray(cart) ||
    cart.length === 0 ||
    cart.some(
      (c) =>
        !Number.isInteger(c.dishId) ||
        !Number.isInteger(c.quantity) ||
        c.quantity < 1 ||
        c.quantity > 50
    )
  )
    return { error: "Корзина пуста или содержит ошибки." };
  if (method === "Доставка" && address.length < 5)
    return { error: "Укажите адрес доставки." };

  const isDelivery = method === "Доставка";
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();

  try {
    // Цены из БД: цена ресторана, а если её нет — базовая цена блюда
    const ids = [...new Set(cart.map((c) => c.dishId))];
    const priceReq = new sql.Request(tx).input("r", sql.Int, restaurantId);
    const idList = bindIds(priceReq, ids);
    const prices = await priceReq.query(`
      SELECT d.DishID AS id, d.Title AS title,
             COALESCE(rd.Price, d.BasePrice) AS price, rd.Availability AS availability
      FROM Dish d
      LEFT JOIN RestaurantDish rd ON rd.DishID = d.DishID AND rd.RestaurantID = @r
      WHERE d.Status = N'Активно' AND d.DishID IN (${idList})
    `);

    const stopped = prices.recordset
      .filter((p) => p.availability === false)
      .map((p) => p.title);
    if (stopped.length)
      throw new UserError(
        `Сейчас недоступны в этом ресторане: ${stopped.join(", ")}. Уберите их из корзины или выберите другой ресторан.`
      );
    if (prices.recordset.length !== ids.length)
      throw new UserError("Некоторые блюда больше не продаются. Обновите меню и корзину.");

    const priceById = new Map<number, number>(
      prices.recordset.map((p) => [p.id, Number(p.price)])
    );
    const itemsSum = cart.reduce(
      (s, c) => s + priceById.get(c.dishId)! * c.quantity,
      0
    );

    // Промокод: одноразовый для каждого гостя
    let promoId: number | null = null;
    let discount = 0;
    if (promoCode) {
      const p = await new sql.Request(tx)
        .input("code", sql.NVarChar(50), promoCode)
        .query(`SELECT PromoID AS id, DiscountType AS type, DiscountValue AS value
                FROM PromoCode
                WHERE Code = @code AND Status = N'Активен'
                  AND SYSDATETIME() BETWEEN ValidFrom AND ValidTo`);
      if (!p.recordset.length)
        throw new UserError("Промокод недействителен или срок его действия истёк.");
      const promo = p.recordset[0];

      // Уже использован этим гостем? Отменённые заказы код не «сжигают»
      const used = await new sql.Request(tx)
        .input("g", sql.Int, session.id)
        .input("p", sql.Int, promo.id)
        .query(`SELECT COUNT(*) AS n FROM CustomerOrder WITH (UPDLOCK)
                WHERE GuestID = @g AND PromoID = @p AND Status <> N'Отменён'`);
      if (used.recordset[0].n > 0)
        throw new UserError("Вы уже использовали этот промокод.");

      // Блюда, к которым применим промокод (нет категорий у промокода = все)
      const eligReq = new sql.Request(tx).input("p", sql.Int, promo.id);
      const eligList = bindIds(eligReq, ids);
      const elig = await eligReq.query(`
        SELECT d.DishID AS id FROM Dish d
        WHERE d.DishID IN (${eligList})
          AND (NOT EXISTS (SELECT 1 FROM PromoCategory WHERE PromoID = @p)
               OR d.CategoryID IN (SELECT CategoryID FROM PromoCategory WHERE PromoID = @p))
      `);
      const eligible = new Set<number>(elig.recordset.map((r) => r.id));
      const eligibleSum = cart
        .filter((c) => eligible.has(c.dishId))
        .reduce((s, c) => s + priceById.get(c.dishId)! * c.quantity, 0);
      if (eligibleSum === 0)
        throw new UserError("Промокод не подходит к блюдам в корзине.");

      const raw =
        promo.type === "Процент"
          ? (eligibleSum * Number(promo.value)) / 100
          : Number(promo.value);
      discount = Math.round(Math.min(raw, eligibleSum) * 100) / 100;
      promoId = promo.id;
    }

    // Доставка: фиксированная сумма. Зона нужна только по схеме БД
    const deliveryCost = isDelivery ? DELIVERY_COST : 0;
    let zoneId: number | null = null;
    if (isDelivery) {
      const z = await new sql.Request(tx)
        .input("r", sql.Int, restaurantId)
        .query(`SELECT TOP 1 ZoneID AS id FROM DeliveryZone
                WHERE RestaurantID = @r ORDER BY ZoneID`);
      if (z.recordset.length) {
        zoneId = z.recordset[0].id;
      } else {
        const created = await new sql.Request(tx)
          .input("r", sql.Int, restaurantId)
          .input("c", sql.Decimal(10, 2), DELIVERY_COST)
          .query(`INSERT INTO DeliveryZone (RestaurantID, Title, DeliveryCost)
                  OUTPUT INSERTED.ZoneID AS id
                  VALUES (@r, N'Доставка по городу', @c)`);
        zoneId = created.recordset[0].id;
      }
    }

    const order = await new sql.Request(tx)
      .input("g", sql.Int, session.id)
      .input("r", sql.Int, restaurantId)
      .input("z", sql.Int, zoneId)
      .input("promo", sql.Int, promoId)
      .input("m", sql.NVarChar(30), method)
      .input("addr", sql.NVarChar(300), isDelivery ? address : null)
      .input("c", sql.NVarChar(1000), comment)
      .input("sum", sql.Decimal(10, 2), itemsSum)
      .input("dc", sql.Decimal(10, 2), deliveryCost)
      .input("pd", sql.Decimal(10, 2), discount)
      .input("total", sql.Decimal(10, 2), itemsSum - discount + deliveryCost)
      .query(`
        INSERT INTO CustomerOrder
          (GuestID, RestaurantID, ZoneID, PromoID, ReceiveMethod, DeliveryAddress, Comment,
           ItemsSum, DeliveryCost, PromoDiscount, TotalSum, Status)
        OUTPUT INSERTED.OrderID AS id
        VALUES (@g, @r, @z, @promo, @m, @addr, @c, @sum, @dc, @pd, @total, N'Ожидает оплаты')
      `);
    const orderId: number = order.recordset[0].id;

    for (const c of cart) {
      await new sql.Request(tx)
        .input("o", sql.Int, orderId)
        .input("d", sql.Int, c.dishId)
        .input("q", sql.Int, c.quantity)
        .input("p", sql.Decimal(10, 2), priceById.get(c.dishId)!)
        .query(`INSERT INTO OrderItem (OrderID, DishID, Quantity, UnitPrice)
                VALUES (@o, @d, @q, @p)`);
    }

    await new sql.Request(tx)
      .input("o", sql.Int, orderId)
      .query(`INSERT INTO OrderStatusHistory (OrderID, Status)
              VALUES (@o, N'Ожидает оплаты')`);

    await tx.commit();
    return { orderId };
  } catch (e) {
    await tx.rollback().catch(() => {});
    if (e instanceof UserError) return { error: e.message };
    console.error(e);
    return { error: "Не удалось оформить заказ. Попробуйте ещё раз." };
  }
}

// Оплата: только онлайн (демо). После неё заказ уходит администратору
export async function payOrder(
  _prev: PayState,
  fd: FormData
): Promise<PayState> {
  const session = await getSession();
  if (!session || session.kind !== "guest")
    return { error: "Войдите в аккаунт." };

  const orderId = Number(fd.get("orderId"));

  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();

  try {
    const o = await new sql.Request(tx)
      .input("id", sql.Int, orderId)
      .input("g", sql.Int, session.id)
      .query(`SELECT TotalSum AS total FROM CustomerOrder WITH (UPDLOCK)
              WHERE OrderID = @id AND GuestID = @g AND Status = N'Ожидает оплаты'`);
    if (!o.recordset.length)
      throw new UserError("Заказ не найден или уже оплачен.");

    const total = Number(o.recordset[0].total);

    const pay = await new sql.Request(tx)
      .input("o", sql.Int, orderId)
      .input("s", sql.Decimal(10, 2), total)
      .input("t", sql.NVarChar(150), `DEMO-${randomUUID()}`)
      .query(`INSERT INTO Payment (OrderID, OperationType, Method, [Sum], Status, [Transaction])
              OUTPUT INSERTED.PayID AS id
              VALUES (@o, N'Оплата', N'Картой онлайн', @s, N'Успешно', @t)`);

    await new sql.Request(tx)
      .input("p", sql.Int, pay.recordset[0].id)
      .input("s", sql.Decimal(10, 2), total)
      .input("f", sql.NVarChar(sql.MAX), JSON.stringify({ demo: true, total }))
      .query(`INSERT INTO Receipt (PayID, Kind, [Sum], FiscalData, Status)
              VALUES (@p, N'Приход', @s, @f, N'Сформирован')`);

    await new sql.Request(tx)
      .input("id", sql.Int, orderId)
      .query(`UPDATE CustomerOrder SET Status = N'Новый' WHERE OrderID = @id`);

    await new sql.Request(tx)
      .input("id", sql.Int, orderId)
      .query(`INSERT INTO OrderStatusHistory (OrderID, Status, Reason)
              VALUES (@id, N'Новый', N'Оплачено онлайн')`);

    await tx.commit();
  } catch (e) {
    await tx.rollback().catch(() => {});
    if (e instanceof UserError) return { error: e.message };
    console.error(e);
    return { error: "Не удалось провести оплату. Попробуйте ещё раз." };
  }

  redirect(`/payment/${orderId}`);
}

// "use server";

// import { redirect } from "next/navigation";
// import { randomUUID } from "crypto";
// import { getPool, sql } from "@/lib/db";
// import { getSession } from "@/lib/session";

// class UserError extends Error {}

// export type OrderState = { error?: string; orderId?: number };
// export type PayState = { error?: string };

// function bindIds(req: sql.Request, ids: number[]) {
//   ids.forEach((id, i) => req.input(`d${i}`, sql.Int, id));
//   return ids.map((_, i) => `@d${i}`).join(",");
// }

// export async function createOrder(
//   _prev: OrderState,
//   fd: FormData
// ): Promise<OrderState> {
//   const session = await getSession();
//   if (!session || session.kind !== "guest")
//     return { error: "Войдите в аккаунт гостя, чтобы оформить заказ." };

//   const restaurantId = Number(fd.get("restaurantId"));
//   const method = String(fd.get("method") ?? "");
//   const zoneId = Number(fd.get("zoneId")) || null;
//   const address = String(fd.get("address") ?? "").trim();
//   const comment = String(fd.get("comment") ?? "").trim() || null;
//   const promoCode = String(fd.get("promo") ?? "").trim();

//   let cart: { dishId: number; quantity: number }[] = [];
//   try {
//     cart = JSON.parse(String(fd.get("items") ?? "[]"));
//   } catch {
//     return { error: "Некорректная корзина." };
//   }

//   if (!restaurantId) return { error: "Выберите ресторан." };
//   if (!["Доставка", "Самовывоз"].includes(method))
//     return { error: "Выберите способ получения." };
//   if (
//     !Array.isArray(cart) ||
//     cart.length === 0 ||
//     cart.some(
//       (c) =>
//         !Number.isInteger(c.dishId) ||
//         !Number.isInteger(c.quantity) ||
//         c.quantity < 1 ||
//         c.quantity > 50
//     )
//   )
//     return { error: "Корзина пуста или содержит ошибки." };
//   if (method === "Доставка" && (!zoneId || address.length < 5))
//     return { error: "Укажите зону и адрес доставки." };

//   const pool = await getPool();
//   const tx = new sql.Transaction(pool);
//   await tx.begin();

//   try {
//     // Цены из БД: цена ресторана, а если её нет — базовая цена блюда
//     const ids = [...new Set(cart.map((c) => c.dishId))];
//     const priceReq = new sql.Request(tx).input("r", sql.Int, restaurantId);
//     const idList = bindIds(priceReq, ids);
//     const prices = await priceReq.query(`
//       SELECT d.DishID AS id, d.Title AS title,
//              COALESCE(rd.Price, d.BasePrice) AS price, rd.Availability AS availability
//       FROM Dish d
//       LEFT JOIN RestaurantDish rd ON rd.DishID = d.DishID AND rd.RestaurantID = @r
//       WHERE d.Status = N'Активно' AND d.DishID IN (${idList})
//     `);

//     const stopped = prices.recordset
//       .filter((p) => p.availability === false)
//       .map((p) => p.title);
//     if (stopped.length)
//       throw new UserError(
//         `Сейчас недоступны в этом ресторане: ${stopped.join(", ")}. Уберите их из корзины или выберите другой ресторан.`
//       );
//     if (prices.recordset.length !== ids.length)
//       throw new UserError("Некоторые блюда больше не продаются. Обновите меню и корзину.");

//     const priceById = new Map<number, number>(
//       prices.recordset.map((p) => [p.id, Number(p.price)])
//     );
//     const itemsSum = cart.reduce(
//       (s, c) => s + priceById.get(c.dishId)! * c.quantity,
//       0
//     );

//     // Промокод
//     let promoId: number | null = null;
//     let discount = 0;
//     if (promoCode) {
//       const p = await new sql.Request(tx)
//         .input("code", sql.NVarChar(50), promoCode)
//         .query(`SELECT PromoID AS id, DiscountType AS type, DiscountValue AS value
//                 FROM PromoCode
//                 WHERE Code = @code AND Status = N'Активен'
//                   AND SYSDATETIME() BETWEEN ValidFrom AND ValidTo`);
//       if (!p.recordset.length)
//         throw new UserError("Промокод недействителен или срок его действия истёк.");
//       const promo = p.recordset[0];

//       // Блюда, к которым применим промокод (нет категорий у промокода = все)
//       const eligReq = new sql.Request(tx).input("p", sql.Int, promo.id);
//       const eligList = bindIds(eligReq, ids);
//       const elig = await eligReq.query(`
//         SELECT d.DishID AS id FROM Dish d
//         WHERE d.DishID IN (${eligList})
//           AND (NOT EXISTS (SELECT 1 FROM PromoCategory WHERE PromoID = @p)
//                OR d.CategoryID IN (SELECT CategoryID FROM PromoCategory WHERE PromoID = @p))
//       `);
//       const eligible = new Set<number>(elig.recordset.map((r) => r.id));
//       const eligibleSum = cart
//         .filter((c) => eligible.has(c.dishId))
//         .reduce((s, c) => s + priceById.get(c.dishId)! * c.quantity, 0);
//       if (eligibleSum === 0)
//         throw new UserError("Промокод не подходит к блюдам в корзине.");

//       const raw =
//         promo.type === "Процент"
//           ? (eligibleSum * Number(promo.value)) / 100
//           : Number(promo.value);
//       discount = Math.round(Math.min(raw, eligibleSum) * 100) / 100;
//       promoId = promo.id;
//     }

//     const afterDiscount = itemsSum - discount;

//     let deliveryCost = 0;
//     if (method === "Доставка") {
//       const z = await new sql.Request(tx)
//         .input("z", sql.Int, zoneId)
//         .input("r", sql.Int, restaurantId)
//         .query(`SELECT DeliveryCost AS cost, FreeFrom AS freeFrom
//                 FROM DeliveryZone WHERE ZoneID = @z AND RestaurantID = @r`);
//       if (!z.recordset.length) throw new UserError("Выберите зону доставки.");
//       const { cost, freeFrom } = z.recordset[0];
//       deliveryCost =
//         freeFrom !== null && afterDiscount >= Number(freeFrom) ? 0 : Number(cost);
//     }

//     const isDelivery = method === "Доставка";
//     const order = await new sql.Request(tx)
//       .input("g", sql.Int, session.id)
//       .input("r", sql.Int, restaurantId)
//       .input("z", sql.Int, isDelivery ? zoneId : null)
//       .input("promo", sql.Int, promoId)
//       .input("m", sql.NVarChar(30), method)
//       .input("addr", sql.NVarChar(300), isDelivery ? address : null)
//       .input("c", sql.NVarChar(1000), comment)
//       .input("sum", sql.Decimal(10, 2), itemsSum)
//       .input("dc", sql.Decimal(10, 2), deliveryCost)
//       .input("pd", sql.Decimal(10, 2), discount)
//       .input("total", sql.Decimal(10, 2), afterDiscount + deliveryCost)
//       .query(`
//         INSERT INTO CustomerOrder
//           (GuestID, RestaurantID, ZoneID, PromoID, ReceiveMethod, DeliveryAddress, Comment,
//            ItemsSum, DeliveryCost, PromoDiscount, TotalSum, Status)
//         OUTPUT INSERTED.OrderID AS id
//         VALUES (@g, @r, @z, @promo, @m, @addr, @c, @sum, @dc, @pd, @total, N'Ожидает оплаты')
//       `);
//     const orderId: number = order.recordset[0].id;

//     for (const c of cart) {
//       await new sql.Request(tx)
//         .input("o", sql.Int, orderId)
//         .input("d", sql.Int, c.dishId)
//         .input("q", sql.Int, c.quantity)
//         .input("p", sql.Decimal(10, 2), priceById.get(c.dishId)!)
//         .query(`INSERT INTO OrderItem (OrderID, DishID, Quantity, UnitPrice)
//                 VALUES (@o, @d, @q, @p)`);
//     }

//     await new sql.Request(tx)
//       .input("o", sql.Int, orderId)
//       .query(`INSERT INTO OrderStatusHistory (OrderID, Status)
//               VALUES (@o, N'Ожидает оплаты')`);

//     await tx.commit();
//     return { orderId };
//   } catch (e) {
//     await tx.rollback().catch(() => {});
//     if (e instanceof UserError) return { error: e.message };
//     console.error(e);
//     return { error: "Не удалось оформить заказ. Попробуйте ещё раз." };
//   }
// }

// export async function payOrder(
//   _prev: PayState,
//   fd: FormData
// ): Promise<PayState> {
//   const session = await getSession();
//   if (!session || session.kind !== "guest")
//     return { error: "Войдите в аккаунт." };

//   const orderId = Number(fd.get("orderId"));
//   const kind = fd.get("method");
//   if (kind !== "card" && kind !== "cash")
//     return { error: "Выберите способ оплаты." };

//   const pool = await getPool();
//   const tx = new sql.Transaction(pool);
//   await tx.begin();

//   try {
//     const o = await new sql.Request(tx)
//       .input("id", sql.Int, orderId)
//       .input("g", sql.Int, session.id)
//       .query(`SELECT TotalSum AS total FROM CustomerOrder WITH (UPDLOCK)
//               WHERE OrderID = @id AND GuestID = @g AND Status = N'Ожидает оплаты'`);
//     if (!o.recordset.length)
//       throw new UserError("Заказ не найден или уже оплачен.");

//     const total = Number(o.recordset[0].total);
//     const paidOnline = kind === "card";

//     const pay = await new sql.Request(tx)
//       .input("o", sql.Int, orderId)
//       .input("m", sql.NVarChar(50), paidOnline ? "Картой онлайн" : "При получении")
//       .input("s", sql.Decimal(10, 2), total)
//       .input("st", sql.NVarChar(30), paidOnline ? "Успешно" : "Ожидает оплаты")
//       .input("t", sql.NVarChar(150), paidOnline ? `DEMO-${randomUUID()}` : null)
//       .query(`INSERT INTO Payment (OrderID, OperationType, Method, [Sum], Status, [Transaction])
//               OUTPUT INSERTED.PayID AS id
//               VALUES (@o, N'Оплата', @m, @s, @st, @t)`);

//     if (paidOnline) {
//       await new sql.Request(tx)
//         .input("p", sql.Int, pay.recordset[0].id)
//         .input("s", sql.Decimal(10, 2), total)
//         .input("f", sql.NVarChar(sql.MAX), JSON.stringify({ demo: true, total }))
//         .query(`INSERT INTO Receipt (PayID, Kind, [Sum], FiscalData, Status)
//                 VALUES (@p, N'Приход', @s, @f, N'Сформирован')`);
//     }

//     await new sql.Request(tx)
//       .input("id", sql.Int, orderId)
//       .query(`UPDATE CustomerOrder SET Status = N'Новый' WHERE OrderID = @id`);

//     await new sql.Request(tx)
//       .input("id", sql.Int, orderId)
//       .input("reason", sql.NVarChar(500), paidOnline ? "Оплачено онлайн" : "Оплата при получении")
//       .query(`INSERT INTO OrderStatusHistory (OrderID, Status, Reason)
//               VALUES (@id, N'Новый', @reason)`);

//     await tx.commit();
//   } catch (e) {
//     await tx.rollback().catch(() => {});
//     if (e instanceof UserError) return { error: e.message };
//     console.error(e);
//     return { error: "Не удалось провести оплату. Попробуйте ещё раз." };
//   }

//   redirect(`/payment/${orderId}`);
// }