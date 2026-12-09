
"use client";

import Link from "next/link";
import { useState } from "react";

export default function LoginPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("Форма работает. Авторизация будет реализована после подключения API.");
  }

  return (
    <div className="page-container auth-container">
      <form className="form-card auth-card" onSubmit={handleSubmit}>
        <span className="eyebrow">С РАДОСТЬЮ ВИДИМ ВАС СНОВА</span>
        <h1>Вход в аккаунт</h1>
        <p>Войдите, чтобы управлять заказами и бронированиями.</p>

        <label>
          Логин или электронная почта
          <input
            type="text"
            required
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="Введите логин"
          />
        </label>

        <label>
          Пароль
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Введите пароль"
          />
        </label>

        <button className="button button-primary full-button" type="submit">
          Войти
        </button>

        {message && <p className="success-message">{message}</p>}

        <p className="auth-bottom">
          Ещё нет аккаунта? <Link href="/register">Зарегистрироваться</Link>
        </p>
      </form>
    </div>
  );
}
