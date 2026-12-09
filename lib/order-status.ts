export const ORDER_ACTIONS: Record<
  string,
  { to: string; label: string; danger?: boolean }[]
> = {
  "Новый": [
    { to: "Подтверждён", label: "Подтвердить" },
    { to: "Отменён", label: "Отклонить", danger: true },
  ],
  "Подтверждён": [
    { to: "Готовится", label: "Начать готовить" },
    { to: "Отменён", label: "Отменить", danger: true },
  ],
  "Готовится": [{ to: "Готов", label: "Готов" }],
  "Готов": [{ to: "Выдан", label: "Выдан гостю" }],
};

export function statusClass(status: string) {
  switch (status) {
    case "Ожидает оплаты": return "status-wait";
    case "Новый": return "status-new";
    case "Подтверждён":
    case "Готовится":
    case "Готов": return "status-work";
    case "Отменён": return "status-cancel";
    default: return "";
  }
}