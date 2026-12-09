import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireGuest } from "@/lib/guards";
import { getGuestOrder } from "@/lib/orders";
import PaymentForm from "./PaymentForm";

async function PaymentContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await requireGuest(`/payment/${id}`);
  const order = await getGuestOrder(Number(id), session.id);
  if (!order) notFound();

  const unpaid = order.status === "Ожидает оплаты";

  return (
    <div className="page-container narrow-container">
      <div className="page-heading">
        <span className="eyebrow">{unpaid ? "ОПЛАТА" : "ЗАКАЗ ПРИНЯТ"}</span>
        <h1>Заказ №{order.id}</h1>
      </div>

      <div className="form-card">
        {order.items.map((i, n) => (
          <div className="summary-row" key={n}>
            <span>{i.title} × {i.quantity}</span>
            <span>{i.price * i.quantity} ₽</span>
          </div>
        ))}
        {order.deliveryCost > 0 && (
          <div className="summary-row"><span>Доставка</span><span>{order.deliveryCost} ₽</span></div>
        )}
        <div className="summary-total">
          <span>К оплате</span><strong>{order.total} ₽</strong>
        </div>

        {unpaid ? (
          <>
            <p className="summary-note">
              Демо-режим: реальные платежи не проводятся, данные карты не запрашиваются.
            </p>
            <PaymentForm orderId={order.id} total={order.total} />
          </>
        ) : (
          <>
            <p className="success-message">
              Спасибо! Заказ передан сотруднику ресторана. Текущий статус: {order.status}.
            </p>
            <Link href="/profile" className="button button-primary full-button">
              Перейти в личный кабинет
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

export default function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
      <PaymentContent params={params} />
    </Suspense>
  );
}