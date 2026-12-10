import { Suspense } from "react";
import { requireStaff } from "@/lib/guards";
import { ROLES } from "@/lib/roles";
import { getRestaurantDishes } from "@/lib/orders";
import { setDishStop } from "../../actions/admin";
import AdminNav from "../AdminNav";

async function StopContent() {
  const s = await requireStaff([ROLES.manager]);

  if (!s.restaurantId) {
    return (
      <div className="page-container">
        <AdminNav active="stop" />
        <p className="empty-message">
          Стоп-лист ведётся по ресторану. Привяжите сотрудника к ресторану (Employee.RestaurantID).
        </p>
      </div>
    );
  }

  const dishes = await getRestaurantDishes(s.restaurantId);

  return (
    <div className="page-container">
      <div className="page-heading">
        <span className="eyebrow">УПРАВЛЕНИЕ РЕСТОРАНОМ</span>
        <h1>Стоп-лист</h1>
        <p>Блюда на стопе нельзя заказать в вашем ресторане.</p>
      </div>

      <AdminNav active="stop" />

      {dishes.map((d) => (
        <div className={`stop-row ${d.available ? "" : "stopped"}`} key={d.id}>
          <div>
            <strong>{d.title}</strong>
            <span className="dish-weight"> · {d.category}</span>
          </div>
          <form action={setDishStop}>
            <input type="hidden" name="dishId" value={d.id} />
            <input type="hidden" name="stop" value={d.available ? "1" : "0"} />
            <button className={`button ${d.available ? "button-danger" : "button-primary"}`}>
              {d.available ? "Поставить на стоп" : "Вернуть в продажу"}
            </button>
          </form>
        </div>
      ))}
    </div>
  );
}

export default function StopPage() {
  return (
    <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
      <StopContent />
    </Suspense>
  );
}