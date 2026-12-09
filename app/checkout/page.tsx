import { Suspense } from "react";
import { getDeliveryZones, getRestaurants } from "@/lib/queries";
import CheckoutForm from "./CheckoutForm";

async function CheckoutContent() {
  const [restaurants, zones] = await Promise.all([
    getRestaurants(),
    getDeliveryZones(),
  ]);
  return <CheckoutForm restaurants={restaurants} zones={zones} />;
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}
    >
      <CheckoutContent />
    </Suspense>
  );
}