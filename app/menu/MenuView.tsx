"use client";

import { useMemo, useState } from "react";
import type { Dish } from "../data";
import AddToCartButton from "../components/AddToCartButton";

export default function MenuView({ dishes }: { dishes: Dish[] }) {
 const [category, setCategory] = useState("Все");
   const [search, setSearch] = useState("");
 
   const categories = ["Все", ...new Set(dishes.map((dish) => dish.category))];
 
   const filteredDishes = useMemo(() => {
     return dishes.filter((dish) => {
       const matchesCategory =
         category === "Все" || dish.category === category;
 
       const matchesSearch = dish.name
         .toLowerCase()
         .includes(search.toLowerCase());
 
       return matchesCategory && matchesSearch;
     });
   }, [category, search]);
 
   return (
     <div className="page-container">
       <div className="page-heading">
         <span className="eyebrow">НАШЕ МЕНЮ</span>
         <h1>Выберите что-нибудь вкусное</h1>
         <p>Блюда, приготовленные с заботой о каждом госте.</p>
       </div>
 
       <input
         className="search-input"
         placeholder="Поиск блюда..."
         value={search}
         onChange={(e) => setSearch(e.target.value)}
       />
 
       <div className="category-list">
         {categories.map((item) => (
           <button
             key={item}
             className={`category-button ${category === item ? "active" : ""}`}
             onClick={() => setCategory(item)}
           >
             {item}
           </button>
         ))}
       </div>
 
       <div className="dish-grid">
         {filteredDishes.map((dish) => (
           <article className="dish-card" key={dish.id}>
             <img src={dish.image} alt={dish.name} />
             <div className="dish-info">
               <span className="dish-category">{dish.category}</span>
               <h3>{dish.name}</h3>
               <p>{dish.description}</p>
               <span className="dish-weight">{dish.weight}</span>
               <div className="dish-bottom">
                 <strong>{dish.price} ₽</strong>
                 <AddToCartButton dish={dish} />
               </div>
             </div>
           </article>
         ))}
       </div>
 
       {filteredDishes.length === 0 && (
         <p className="empty-message">Ничего не найдено. Попробуйте изменить поиск.</p>
       )}
     </div>
   );
}