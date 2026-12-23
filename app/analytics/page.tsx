import { Suspense } from "react";
import { requireStaff } from "@/lib/guards";
import { ROLES } from "@/lib/roles";
import { getAnalytics, getRestaurantOptions, parsePeriod } from "@/lib/analytics";
import "./analytics.css";

type Search = Promise<{ from?: string; to?: string; restaurant?: string | string[] }>;

const money = (n: number) => `${Math.round(n).toLocaleString("ru-RU")} ₽`;

function Report({ title, href, head, rows }: {
  title: string; href: string; head: string[]; rows: (string | number)[][];
}) {
  return (
    <section className="an-report">
      <div className="an-report-top">
        <h2>{title}</h2>
        {rows.length > 0 && <a href={href} download>Скачать CSV</a>}
      </div>
      {rows.length === 0 ? (
        <p>За этот период продаж нет. Выберите другие даты.</p>
      ) : (
        <div className="an-scroll">
          <table>
            <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>{row.map((c, j) => <td key={j}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

async function AnalyticsContent({ searchParams }: { searchParams: Search }) {
  await requireStaff([ROLES.analyst]);
  const period = parsePeriod(await searchParams);
  const [data, restaurants] = await Promise.all([getAnalytics(period), getRestaurantOptions()]);
  const t = data.totals;

  const dates = { from: period.from, to: period.to };
  const link = (report: string) => {
    const q = new URLSearchParams({ report, ...dates });
    period.restaurantIds.forEach((id) => q.append("restaurant", String(id)));
    return `/analytics/export?${q}`;
  };

  return (
    <div className="page-container an-page">
      <h1>Аналитика</h1>

      <form className="an-filter" key={`${period.from}${period.to}${period.restaurantIds}`}>
        <label>С <input type="date" name="from" defaultValue={period.from} /></label>
        <label>По <input type="date" name="to" defaultValue={period.to} /></label>
        <fieldset className="an-restaurants">
          <legend>Рестораны (ничего не отмечено — вся сеть)</legend>
          {restaurants.map((r) => (
            <label key={r.id}>
              <input type="checkbox" name="restaurant" value={r.id}
                defaultChecked={period.restaurantIds.includes(r.id)} /> {r.name}
            </label>
          ))}
        </fieldset>
        <button>Показать</button>
        <a href={`/analytics?${new URLSearchParams(dates)}`}>Вся сеть</a>
      </form>

      <dl className="an-totals">
        <div><dt>Выручка</dt><dd>{money(t.revenue)}</dd></div>
        <div><dt>Заказов</dt><dd>{t.orders}</dd></div>
        <div><dt>Средний чек</dt><dd>{money(t.avgCheck)}</dd></div>
        <div><dt>Скидки по промокодам</dt><dd>{money(t.discount)}</dd></div>
        <div><dt>Отменено заказов</dt><dd>{t.cancelled}</dd></div>
      </dl>

      <Report title="Продажи по дням" href={link("days")}
        head={["Дата", "Заказов", "Выручка"]}
        rows={data.days.map((d) => [d.day, d.orders, money(d.revenue)])} />
      <Report title="Популярные блюда" href={link("dishes")}
        head={["Блюдо", "Продано, шт.", "Сумма без скидок"]}
        rows={data.dishes.map((d) => [d.title, d.quantity, money(d.revenue)])} />
      <Report title="Рестораны" href={link("restaurants")}
        head={["Ресторан", "Город", "Заказов", "Выручка"]}
        rows={data.restaurants.map((r) => [r.name, r.city, r.orders, money(r.revenue)])} />
    </div>
  );
}

export default function AnalyticsPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={<div className="page-container"><p>Загружаем…</p></div>}>
      <AnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
