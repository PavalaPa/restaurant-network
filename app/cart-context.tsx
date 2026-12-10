"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import type { Dish } from "./data";

export type CartItem = { dish: Dish; quantity: number };

const KEY = "restaurant-cart";
const EMPTY: CartItem[] = []; // снимок для сервера и гидратации: всегда пустая корзина
let cache: CartItem[] | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): CartItem[] {
  if (cache) return cache;
  let next: CartItem[] = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(parsed)) next = parsed;
  } catch {
    /* повреждённые данные — начинаем с пустой корзины */
  }
  cache = next;
  return next;
}

function getServerSnapshot() {
  return EMPTY;
}

function setItems(next: CartItem[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* localStorage недоступен */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null; // корзину изменили в другой вкладке
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const addItem = (dish: Dish) => {
  const current = getSnapshot();
  const existing = current.find((i) => i.dish.id === dish.id);
  setItems(
    existing
      ? current.map((i) => (i.dish.id === dish.id ? { ...i, quantity: i.quantity + 1 } : i))
      : [...current, { dish, quantity: 1 }]
  );
};

const removeItem = (id: number) =>
  setItems(getSnapshot().filter((i) => i.dish.id !== id));

const updateQuantity = (id: number, quantity: number) => {
  if (quantity <= 0) return removeItem(id);
  setItems(getSnapshot().map((i) => (i.dish.id === id ? { ...i, quantity } : i)));
};

const clearCart = () => setItems([]);

export function useCart() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const total = items.reduce((s, i) => s + i.dish.price * i.quantity, 0);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  return { items, addItem, removeItem, updateQuantity, clearCart, total, count };
}

// Оставлен для совместимости с layout.tsx: состояние теперь живёт вне React
export function CartProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
// "use client";

// import {
//   createContext,
//   useContext,
//   useEffect,
//   useState,
//   ReactNode,
// } from "react";
// import { Dish } from "./data";

// type CartItem = {
//   dish: Dish;
//   quantity: number;
// };

// type CartContextType = {
//   items: CartItem[];
//   addItem: (dish: Dish) => void;
//   removeItem: (id: number) => void;
//   updateQuantity: (id: number, quantity: number) => void;
//   clearCart: () => void;
//   total: number;
//   count: number;
// };

// const CartContext = createContext<CartContextType | null>(null);

// export function CartProvider({ children }: { children: ReactNode }) {
//   const [items, setItems] = useState<CartItem[]>([]);
//   const [loaded, setLoaded] = useState(false);

//   useEffect(() => {
//     const saved = localStorage.getItem("restaurant-cart");

//     if (saved) {
//       try {
//         setItems(JSON.parse(saved));
//       } catch {
//         localStorage.removeItem("restaurant-cart");
//       }
//     }

//     setLoaded(true);
//   }, []);

//   useEffect(() => {
//     if (loaded) {
//       localStorage.setItem("restaurant-cart", JSON.stringify(items));
//     }
//   }, [items, loaded]);

//   function addItem(dish: Dish) {
//     setItems((current) => {
//       const existing = current.find((item) => item.dish.id === dish.id);

//       if (existing) {
//         return current.map((item) =>
//           item.dish.id === dish.id
//             ? { ...item, quantity: item.quantity + 1 }
//             : item
//         );
//       }

//       return [...current, { dish, quantity: 1 }];
//     });
//   }

//   function removeItem(id: number) {
//     setItems((current) =>
//       current.filter((item) => item.dish.id !== id)
//     );
//   }

//   function updateQuantity(id: number, quantity: number) {
//     if (quantity <= 0) {
//       removeItem(id);
//       return;
//     }

//     setItems((current) =>
//       current.map((item) =>
//         item.dish.id === id ? { ...item, quantity } : item
//       )
//     );
//   }

//   function clearCart() {
//     setItems([]);
//   }

//   const total = items.reduce(
//     (sum, item) => sum + item.dish.price * item.quantity,
//     0
//   );

//   const count = items.reduce(
//     (sum, item) => sum + item.quantity,
//     0
//   );

//   return (
//     <CartContext.Provider
//       value={{
//         items,
//         addItem,
//         removeItem,
//         updateQuantity,
//         clearCart,
//         total,
//         count,
//       }}
//     >
//       {children}
//     </CartContext.Provider>
//   );
// }

// export function useCart() {
//   const context = useContext(CartContext);

//   if (!context) {
//     throw new Error("useCart должен использоваться внутри CartProvider");
//   }

//   return context;
// }
