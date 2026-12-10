export type Promo = {
  code: string;
  type: "Процент" | "Сумма";
  value: number;
  validTo: string;
  categories: string[]; // пусто = на весь заказ
};

export function describePromo(p: Promo) {
  const size = p.type === "Процент" ? `−${p.value}%` : `−${p.value} ₽`;
  return `${size} ${p.categories.length ? `на: ${p.categories.join(", ")}` : "на весь заказ"}`;
}

// Только для предпросмотра. Окончательно скидку считает сервер
export function calcDiscount(
  p: Promo,
  items: { category: string; price: number; quantity: number }[]
) {
  const eligible = items
    .filter((i) => !p.categories.length || p.categories.includes(i.category))
    .reduce((s, i) => s + i.price * i.quantity, 0);
  const raw = p.type === "Процент" ? (eligible * p.value) / 100 : p.value;
  return Math.round(Math.min(raw, eligible) * 100) / 100;
}