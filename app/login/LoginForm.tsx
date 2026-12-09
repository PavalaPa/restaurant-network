"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login, type FormState } from "../actions/auth";

export default function LoginForm() {
  const next = useSearchParams().get("next") ?? "";
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});

  return (
    <div className="page-container auth-container">
      <form className="form-card auth-card" action={action}>
        <span className="eyebrow">С РАДОСТЬЮ ВИДИМ ВАС СНОВА</span>
        <h1>Вход в аккаунт</h1>
        <p>Для гостей и сотрудников ресторана.</p>

        <input type="hidden" name="next" value={next} />

        <label>
          Логин или электронная почта
          <input name="login" required defaultValue={state.values?.login} />
        </label>

        <label>
          Пароль
          <input name="password" type="password" required />
        </label>

        <button className="button button-primary full-button" disabled={pending}>
          {pending ? "Входим…" : "Войти"}
        </button>

        {state.error && <p className="error-message">{state.error}</p>}

        <p className="auth-bottom">
          Ещё нет аккаунта? <Link href="/register">Зарегистрироваться</Link>
        </p>
      </form>
    </div>
  );
}