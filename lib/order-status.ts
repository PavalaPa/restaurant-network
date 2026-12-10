import { ROLES } from "./roles";

export type OrderAction = { to: string; label: string; danger?: boolean };

const BY_ROLE: Record<string, Record<string, OrderAction[]>> = {
  [ROLES.manager]: {
    "Новый": [
      { to: "Подтверждён", label: "Подтвердить" },
      { to: "Отменён", label: "Отклонить", danger: true },
    ],
    "Подтверждён": [{ to: "Отменён", label: "Отменить", danger: true }],
    "Готов": [{ to: "Выдан", label: "Выдан гостю" }],
  },
  [ROLES.cook]: {
    "Подтверждён": [{ to: "Готовится", label: "Взять в работу" }],
    "Готовится": [{ to: "Готов", label: "Готово" }],
  },
};

export function actionsFor(role: string | undefined, status: string): OrderAction[] {
  return (role && BY_ROLE[role]?.[status]) || [];
}

export function statusClass(status: string) {
  switch (status) {
    case "Ожидает оплаты":
    case "Ожидает": return "status-wait";
    case "Новый": return "status-new";
    case "Подтверждён":
    case "Готовится": return "status-work";
    case "Готов":
    case "Выдан":
    case "Подтверждено": return "status-ok";
    case "Отменён":
    case "Отклонено": return "status-cancel";
    default: return "";
  }
}

// export const ORDER_ACTIONS: Record<
//   string,
//   { to: string; label: string; danger?: boolean }[]
// > = {
//   "Новый": [
//     { to: "Подтверждён", label: "Подтвердить" },
//     { to: "Отменён", label: "Отклонить", danger: true },
//   ],
//   "Подтверждён": [
//     { to: "Готовится", label: "Начать готовить" },
//     { to: "Отменён", label: "Отменить", danger: true },
//   ],
//   "Готовится": [{ to: "Готов", label: "Готов" }],
//   "Готов": [{ to: "Выдан", label: "Выдан гостю" }],
// };

// export function statusClass(status: string) {
//   switch (status) {
//     case "Ожидает оплаты": return "status-wait";
//     case "Новый": return "status-new";
//     case "Подтверждён":
//     case "Готовится":
//     case "Готов": return "status-work";
//     case "Отменён": return "status-cancel";
//     default: return "";
//   }
// }