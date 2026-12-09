
export type Dish = {
  id: number;
  name: string;
  description: string;
  category: string;
  price: number;
  weight: string;
  image: string;
};

export const dishes: Dish[] = [
  {
    id: 1,
    name: "Паста Карбонара",
    description: "Паста, бекон, сливочный соус, пармезан",
    category: "Горячее",
    price: 590,
    weight: "320 г",
    image: "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=700",
  },
  {
    id: 2,
    name: "Пицца Маргарита",
    description: "Томатный соус, моцарелла, базилик",
    category: "Пицца",
    price: 650,
    weight: "450 г",
    image: "https://images.unsplash.com/photo-1579751626657-72bc17010498?w=700",
  },
  {
    id: 3,
    name: "Цезарь с курицей",
    description: "Курица, салат романо, томаты, соус Цезарь",
    category: "Салаты",
    price: 480,
    weight: "250 г",
    image: "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?w=700",
  },
  {
    id: 4,
    name: "Бургер с говядиной",
    description: "Говяжья котлета, сыр, овощи, фирменный соус",
    category: "Горячее",
    price: 550,
    weight: "350 г",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700",
  },
  {
    id: 5,
    name: "Чизкейк",
    description: "Нежный сливочный десерт с ягодным соусом",
    category: "Десерты",
    price: 320,
    weight: "150 г",
    image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=700",
  },
  {
    id: 6,
    name: "Лимонад",
    description: "Домашний лимонад с лимоном и мятой",
    category: "Напитки",
    price: 220,
    weight: "400 мл",
    image: "https://images.unsplash.com/photo-1513558161293-cdaf765edfd4?w=700",
  },
];

export const restaurants = [
  {
    id: 1,
    name: "Ресторан на Центральной",
    address: "ул. Центральная, 15",
    city: "Москва",
  },
  {
    id: 2,
    name: "Ресторан на Набережной",
    address: "Набережная, 8",
    city: "Москва",
  },
  {
    id: 3,
    name: "Ресторан в центре",
    address: "ул. Мира, 24",
    city: "Санкт-Петербург",
  },
];
