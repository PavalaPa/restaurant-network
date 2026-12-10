import { Suspense } from "react";
import { requireGuest } from "@/lib/guards";
import { getRestaurants } from "@/lib/queries";
import { getActivePromos } from "@/lib/orders";
import CheckoutForm from "./CheckoutForm";

async function CheckoutContent() {
  const s = await requireGuest("/checkout");
  const [restaurants, promos] = await Promise.all([
    getRestaurants(),
    getActivePromos(s.id),
  ]);
  return <CheckoutForm restaurants={restaurants} promos={promos} />;
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
      <CheckoutContent />
    </Suspense>
  );
}
// import { Suspense } from "react";
// import { requireGuest } from "@/lib/guards";
// import { getDeliveryZones, getRestaurants } from "@/lib/queries";
// import { getActivePromos } from "@/lib/orders";
// import CheckoutForm from "./CheckoutForm";

// async function CheckoutContent() {
//   await requireGuest("/checkout"); // не вошёл → /login?next=/checkout, после входа вернётся сюда
//   const [restaurants, zones, promos] = await Promise.all([
//     getRestaurants(),
//     getDeliveryZones(),
//     getActivePromos(),
//   ]);
//   return <CheckoutForm restaurants={restaurants} zones={zones} promos={promos} />;
// }

// export default function CheckoutPage() {
//   return (
//     <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
//       <CheckoutContent />
//     </Suspense>
//   );
// }
// // import { Suspense } from "react";
// // import { getDeliveryZones, getRestaurants } from "@/lib/queries";
// // import CheckoutForm from "./CheckoutForm";

// // async function CheckoutContent() {
// //   const [restaurants, zones] = await Promise.all([
// //     getRestaurants(),
// //     getDeliveryZones(),
// //   ]);
// //   return <CheckoutForm restaurants={restaurants} zones={zones} />;
// // }

// // export default function CheckoutPage() {
// //   return (
// //     <Suspense
// //       fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}
// //     >
// //       <CheckoutContent />
// //     </Suspense>
// //   );
// // }