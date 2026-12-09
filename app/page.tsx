
import Link from "next/link";
import { dishes } from "./data";
import AddToCartButton from "./components/AddToCartButton";
import { getDishes } from "@/lib/queries";

//export const dynamic = "force-dynamic";

export default async function HomePage() {
  const popularDishes = (await getDishes()).slice(0, 3);
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">РЕСТОРАННАЯ СЕТЬ</span>
          <h1>
            Вкус, который
            <br />
            <span>объединяет.</span>
          </h1>
          <p>
            Любимые блюда, уютная атмосфера и возможность
            заказать всё, что хочется, в одном месте.
          </p>

          <div className="hero-actions">
            <Link href="/menu" className="button button-primary">
              Посмотреть меню
            </Link>
            <Link href="/reservations" className="button button-outline">
              Забронировать столик
            </Link>
          </div>
        </div>

        <div className="hero-image">
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=1200"
            alt="Уютный ресторан с сервировкой стола"
          />
          <div className="hero-note">
            <span>✦</span>
            <div>
              <strong>Создаём атмосферу</strong>
              <p>Для ваших особенных моментов</p>
            </div>
          </div>
        </div>
      </section>

      <section className="features section">
        <div className="section-heading">
          <span className="eyebrow">ПОЧЕМУ МЫ</span>
          <h2>Больше, чем просто ресторан</h2>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon">♨</span>
            <h3>Свежие блюда</h3>
            <p>Готовим из качественных продуктов непосредственно перед подачей.</p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">⌖</span>
            <h3>Удобное расположение</h3>
            <p>Несколько ресторанов, чтобы вы могли выбрать подходящий.</p>
          </article>

          <article className="feature-card">
            <span className="feature-icon">♡</span>
            <h3>Забота о гостях</h3>
            <p>Удобное бронирование, заказ и история посещений в личном кабинете.</p>
          </article>
        </div>
      </section>

      <section className="section popular-section">
        <div className="section-heading heading-row">
          <div>
            <span className="eyebrow">ВЫБОР ГОСТЕЙ</span>
            <h2>Популярные блюда</h2>
          </div>
          <Link href="/menu" className="text-link">Всё меню →</Link>
        </div>

        <div className="dish-grid">
          {popularDishes.map((dish) => (
            <article className="dish-card" key={dish.id}>
              <img src={dish.image} alt={dish.name} />
              <div className="dish-info">
                <span className="dish-category">{dish.category}</span>
                <h3>{dish.name}</h3>
                <p>{dish.description}</p>
                <div className="dish-bottom">
                  <strong>{dish.price} ₽</strong>
                  <AddToCartButton dish={dish} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="booking-banner">
        <div>
          <span className="eyebrow">ВАШ ВЕЧЕР НАЧИНАЕТСЯ ЗДЕСЬ</span>
          <h2>Запланируйте встречу с близкими</h2>
          <p>Выберите ресторан и удобное время — остальное мы подготовим.</p>
        </div>
        <Link href="/reservations" className="button button-light">
          Забронировать столик
        </Link>
      </section>
    </>
  );
}
