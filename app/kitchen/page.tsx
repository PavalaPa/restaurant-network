import { Suspense } from "react";
import { requireStaff } from "@/lib/guards";
import { ROLES } from "@/lib/roles";
import { getKitchenOrders, type OrderView } from "@/lib/orders";
import { actionsFor } from "@/lib/order-status";
import { changeOrderStatus } from "../actions/admin";
import AutoRefresh from "./AutoRefresh";

function KitchenCard({ o }: { o: OrderView }) {
  const action = actionsFor(ROLES.cook, o.status)[0];

  return (
    <article className={`kitchen-card ${o.status === "Готовится" ? "cooking" : ""}`}>
      <div className="kitchen-top">
        <span className="kitchen-number">№{o.id}</span>
        <span className="kitchen-method">{o.method}</span>
      </div>
      <p className="kitchen-time">{o.createdAt} · {o.restaurant}</p>

      <ul className="kitchen-items">
        {o.items.map((i, n) => (
          <li key={n}><strong>{i.quantity}×</strong> {i.title}</li>
        ))}
      </ul>

      {o.comment && <p className="kitchen-comment">💬 {o.comment}</p>}

      {action && (
        <form action={changeOrderStatus}>
          <input type="hidden" name="orderId" value={o.id} />
          <input type="hidden" name="from" value={o.status} />
          <input type="hidden" name="to" value={action.to} />
          <button className="kitchen-button">{action.label}</button>
        </form>
      )}
    </article>
  );
}

async function KitchenContent() {
  const s = await requireStaff([ROLES.cook]);
  const orders = await getKitchenOrders(s.restaurantId ?? null);
  const cooking = orders.filter((o) => o.status === "Готовится");
  const queue = orders.filter((o) => o.status === "Подтверждён");

  return (
    <div className="page-container kitchen-page">
      <AutoRefresh seconds={10} />
      <h1 className="kitchen-title">Кухня</h1>

      {orders.length === 0 && <p className="kitchen-empty">Новых заказов нет ✓</p>}

      {cooking.length > 0 && (
        <>
          <h2 className="kitchen-section">Готовится сейчас</h2>
          <div className="kitchen-grid">
            {cooking.map((o) => <KitchenCard key={o.id} o={o} />)}
          </div>
        </>
      )}

      {queue.length > 0 && (
        <>
          <h2 className="kitchen-section">В очереди ({queue.length})</h2>
          <div className="kitchen-grid">
            {queue.map((o) => <KitchenCard key={o.id} o={o} />)}
          </div>
        </>
      )}
    </div>
  );
}

export default function KitchenPage() {
  return (
    <Suspense fallback={<div className="page-container"><p className="kitchen-empty">Загружаем…</p></div>}>
      <KitchenContent />
    </Suspense>
  );
}