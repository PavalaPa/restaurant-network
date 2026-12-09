
"use client";

import { Dish } from "../data";
import { useCart } from "../cart-context";

export default function AddToCartButton({ dish }: { dish: Dish }) {
  const { addItem } = useCart();

  return (
    <button className="button button-primary" onClick={() => addItem(dish)}>
      <span>+</span> В корзину
    </button>
  );
}
