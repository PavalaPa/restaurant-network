"use client";

import { useActionState } from "react";
import { payOrder, type PayState } from "../../actions/orders";

export default function PaymentForm({ orderId, total }: { orderId: number; total: number }) {
  const [state, action, pending] = useActionState<PayState, FormData>(payOrder, {});

  return (
    <form action={action}>
      <input type="hidden" name="orderId" value={orderId} />
      <button className="button button-primary full-button" disabled={pending}>
        {pending ? "Проводим оплату…" : `Оплатить картой ${total} ₽`}
      </button>
      {state.error && <p className="error-message">{state.error}</p>}
    </form>
  );
}

// "use client";

// import { useActionState } from "react";
// import { payOrder, type PayState } from "../../actions/orders";

// export default function PaymentForm({ orderId, total }: { orderId: number; total: number }) {
//   const [state, action, pending] = useActionState<PayState, FormData>(payOrder, {});

//   return (
//     <form action={action}>
//       <input type="hidden" name="orderId" value={orderId} />
//       <button name="method" value="card" className="button button-primary full-button" disabled={pending}>
//         Оплатить картой {total} ₽
//       </button>
//       <br /><br />
//       <button name="method" value="cash" className="button button-outline full-button" disabled={pending}>
//         Оплатить при получении
//       </button>
//       {state.error && <p className="error-message">{state.error}</p>}
//     </form>
//   );
// }