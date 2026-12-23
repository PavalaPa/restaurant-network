"use server";

import { revalidatePath } from "next/cache";
import { roleHome } from "@/lib/roles";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { getPool, sql } from "@/lib/db";
import { createSession, destroySession } from "@/lib/session";

export type FormState = { error?: string; values?: Record<string, string> };

function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") ? next : null;
}

export async function register(
  _prev: FormState,
  fd: FormData
): Promise<FormState> {
  const values = {
    name: String(fd.get("name") ?? "").trim(),
    email: String(fd.get("email") ?? "").trim().toLowerCase(),
    phone: String(fd.get("phone") ?? "").trim(),
    login: String(fd.get("login") ?? "").trim(),
  };
  const password = String(fd.get("password") ?? "");
  const consent = fd.get("consent") === "on";

  if (!values.name || !values.email || !values.phone || !values.login)
    return { error: "Заполните все поля.", values };
  if (password.length < 6)
    return { error: "Пароль — минимум 6 символов.", values };
  if (!consent)
    return {
      error: "Необходимо согласие на обработку персональных данных.",
      values,
    };

  const pool = await getPool();
  const dup = await pool
    .request()
    .input("login", sql.NVarChar(100), values.login)
    .input("email", sql.NVarChar(150), values.email)
    .input("phone", sql.NVarChar(20), values.phone)
    .query(`
      SELECT
        (SELECT COUNT(*) FROM Guest WHERE Login=@login)
          + (SELECT COUNT(*) FROM Employee WHERE Login=@login) AS byLogin,
        (SELECT COUNT(*) FROM Guest WHERE Email=@email) AS byEmail,
        (SELECT COUNT(*) FROM Guest WHERE Phone=@phone) AS byPhone
    `);
  const d = dup.recordset[0];
  if (d.byLogin) return { error: "Этот логин уже занят.", values };
  if (d.byEmail) return { error: "Эта почта уже зарегистрирована.", values };
  if (d.byPhone) return { error: "Этот телефон уже зарегистрирован.", values };

  const hash = await bcrypt.hash(password, 10);
  const res = await pool
    .request()
    .input("name", sql.NVarChar(150), values.name)
    .input("phone", sql.NVarChar(20), values.phone)
    .input("email", sql.NVarChar(150), values.email)
    .input("login", sql.NVarChar(100), values.login)
    .input("hash", sql.NVarChar(255), hash)
    .query(`
      INSERT INTO Guest (Name, Phone, Email, Login, PasswordHash, ConsentPD)
      OUTPUT INSERTED.GuestID AS id
      VALUES (@name, @phone, @email, @login, @hash, 1)
    `);

  await createSession({
    kind: "guest",
    id: res.recordset[0].id,
    name: values.name,
  });
  revalidatePath("/", "layout");
  redirect("/profile");
}

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const loginValue = String(fd.get("login") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const next = String(fd.get("next") ?? "");
  const values = { login: loginValue };
  const fail: FormState = { error: "Неверный логин или пароль.", values };

  if (!loginValue || !password) return fail;
  const pool = await getPool();

  // 1. Гость (по логину или почте)
  const guest = (
    await pool
      .request()
      .input("v", sql.NVarChar(150), loginValue)
      .query(`
        SELECT GuestID AS id, Name AS name, PasswordHash AS hash, Status AS status
        FROM Guest WHERE Login=@v OR Email=@v
      `)
  ).recordset[0];

  if (guest) {
    if (!(await bcrypt.compare(password, guest.hash))) return fail;
    if (guest.status !== "Активен")
      return { error: "Аккаунт неактивен. Обратитесь в ресторан.", values };

    await createSession({ kind: "guest", id: guest.id, name: guest.name });
    revalidatePath("/", "layout");
    redirect(safeNext(next) ?? "/profile");
  }

  // 2. Сотрудник (по логину)
  const emp = (
    await pool
      .request()
      .input("v", sql.NVarChar(100), loginValue)
      .query(`
        SELECT EmployeeID AS id, Name AS name, Lastname AS lastname,
               Role AS role, RestaurantID AS restaurantId, PasswordHash AS hash, Status AS status
        FROM Employee WHERE Login=@v
      `)
  ).recordset[0];

  if (!emp || !(await bcrypt.compare(password, emp.hash))) return fail;
  if (emp.status !== "Активен")
    return { error: "Учётная запись сотрудника неактивна.", values };

  await createSession({
    kind: "employee",
    id: emp.id,
    name: `${emp.name} ${emp.lastname}`,
    role: emp.role,
    restaurantId: emp.restaurantId ?? null,
  });
  revalidatePath("/", "layout");
  redirect(roleHome(emp.role));
  //redirect("/admin");
}

export async function logout() {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/login");
}