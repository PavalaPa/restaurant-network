// app/analytics/export/route.ts
import { getStaff } from "@/lib/staff";
import { ROLES } from "@/lib/roles";
import { getAnalytics, parsePeriod } from "@/lib/analytics";

// Ячейка CSV: экранирование и защита от формул в Excel
function cell(v: string | number) {
  let s = typeof v === "number" ? String(v).replace(".", ",") : v;
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: Request) {
  const s = await getStaff();
  if (!s || s.role !== ROLES.analyst) return new Response("Нет доступа", { status: 403 });

  const q = new URL(req.url).searchParams;
  const period = parsePeriod({
    from: q.get("from") ?? undefined,
    to: q.get("to") ?? undefined,
    restaurant: q.getAll("restaurant"),
  });
  const data = await getAnalytics(period);

  const reports: Record<string, (string | number)[][]> = {
    days: [["Дата", "Заказов", "Выручка"],
      ...data.days.map((d) => [d.day, d.orders, d.revenue])],
    dishes: [["Блюдо", "Продано, шт.", "Сумма без скидок"],
      ...data.dishes.map((d) => [d.title, d.quantity, d.revenue])],
    restaurants: [["Ресторан", "Город", "Заказов", "Выручка"],
      ...data.restaurants.map((r) => [r.name, r.city, r.orders, r.revenue])],
  };

  const name = q.get("report") ?? "";
  if (!Object.hasOwn(reports, name)) return new Response("Неизвестный отчёт", { status: 400 });

  // BOM и «;» — чтобы Excel с русской локалью открыл файл без кракозябр
  const csv = "\uFEFF" + reports[name].map((row) => row.map(cell).join(";")).join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}_${period.from}_${period.to}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
