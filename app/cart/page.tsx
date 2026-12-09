
"use client";

import Link from "next/link";
import { useCart } from "../cart-context";

export default function CartPage() {
  const { items, total, updateQuantity, removeItem, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="page-container empty-cart">
        <span className="empty-icon">🛍</span>
        <h1>Ваша корзина пока пуста</h1>
        <p>Самое время выбрать что-нибудь вкусное!</p>
        <Link href="/menu" className="button button-primary">
          Перейти в меню
        </Link>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-heading">
        <span className="eyebrow">ВАШ ЗАКАЗ</span>
        <h1>Корзина</h1>
      </div>

      <div className="cart-layout">
        <div className="cart-items">
          {items.map(({ dish, quantity }) => (
            <article className="cart-item" key={dish.id}>
              <img src={dish.image} alt={dish.name} />

              <div className="cart-item-info">
                <h3>{dish.name}</h3>
                <p>{dish.weight}</p>
                <strong>{dish.price * quantity} ₽</strong>
              </div>

              <div className="quantity-control">
                <button onClick={() => updateQuantity(dish.id, quantity - 1)}>
                  −
                </button>
                <span>{quantity}</span>
                <button onClick={() => updateQuantity(dish.id, quantity + 1)}>
                  +
                </button>
              </div>

              <button
                className="remove-button"
                onClick={() => removeItem(dish.id)}
                aria-label={`Удалить ${dish.name}`}
              >
                ×
              </button>
            </article>
          ))}

          <button className="text-link clear-button" onClick={clearCart}>
            Очистить корзину
          </button>
        </div>

        <aside className="order-summary">
          <h2>Ваш заказ</h2>
          <div className="summary-row">
            <span>Блюда</span>
            <span>{total} ₽</span>
          </div>
          <div className="summary-row">
            <span>Доставка</span>
            <span>Рассчитывается отдельно</span>
          </div>
          <div className="summary-total">
            <span>Итого</span>
            <strong>{total} ₽</strong>
          </div>
          <Link href="/login" className="button button-primary full-button">
            Перейти к оформлению
          </Link>
          <p className="summary-note">
            Для оформления заказа необходимо войти в аккаунт.
          </p>
        </aside>
      </div>
    </div>
  );
}
