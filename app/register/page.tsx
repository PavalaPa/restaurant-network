
"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register, type FormState } from "../actions/auth";

export default function RegisterPage() {
  const [state, action, pending] = useActionState<FormState, FormData>(register, {});
  const v = state.values;

  return (
    <div className="page-container auth-container">
      <form className="form-card auth-card" action={action}>
        <span className="eyebrow">СТАНЬТЕ НАШИМ ГОСТЕМ</span>
        <h1>Регистрация</h1>
        <p>Создайте аккаунт, чтобы заказывать и бронировать столики.</p>

        <label>Имя
          <input name="name" required defaultValue={v?.name} />
        </label>
        <label>Электронная почта
          <input name="email" type="email" required defaultValue={v?.email} />
        </label>
        <label>Телефон
          <input name="phone" type="tel" required placeholder="+7..." defaultValue={v?.phone} />
        </label>
        <label>Логин
          <input name="login" required defaultValue={v?.login} />
        </label>
        <label>Пароль
          <input name="password" type="password" required minLength={6} />
        </label>

        <label className="checkbox-label">
          <input name="consent" type="checkbox" />
          Согласен на обработку персональных данных
        </label>

        <button className="button button-primary full-button" disabled={pending}>
          {pending ? "Создаём…" : "Создать аккаунт"}
        </button>

        {state.error && <p className="error-message">{state.error}</p>}

        <p className="auth-bottom">
          Уже есть аккаунт? <Link href="/login">Войти</Link>
        </p>
      </form>
    </div>
  );
}
// "use client";

// import Link from "next/link";
// import { useState } from "react";

// export default function RegisterPage() {
//   const [name, setName] = useState("");
//   const [email, setEmail] = useState("");
//   const [phone, setPhone] = useState("");
//   const [login, setLogin] = useState("");
//   const [password, setPassword] = useState("");
//   const [consent, setConsent] = useState(false);
//   const [message, setMessage] = useState("");

//   function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
//     e.preventDefault();

//     if (!consent) {
//       setMessage("Необходимо согласие на обработку персональных данных.");
//       return;
//     }

//     setMessage("Форма заполнена. Регистрация будет подключена к серверу позже.");
//   }

//   return (
//     <div className="page-container auth-container">
//       <form className="form-card auth-card" onSubmit={handleSubmit}>
//         <span className="eyebrow">СТАНЬТЕ НАШИМ ГОСТЕМ</span>
//         <h1>Регистрация</h1>
//         <p>Создайте аккаунт, чтобы пользоваться всеми возможностями.</p>

//         <label>
//           Имя
//           <input required value={name} onChange={(e) => setName(e.target.value)} />
//         </label>

//         <label>
//           Электронная почта
//           <input
//             type="email"
//             required
//             value={email}
//             onChange={(e) => setEmail(e.target.value)}
//           />
//         </label>

//         <label>
//           Телефон
//           <input
//             type="tel"
//             required
//             value={phone}
//             onChange={(e) => setPhone(e.target.value)}
//             placeholder="+7..."
//           />
//         </label>

//         <label>
//           Логин
//           <input required value={login} onChange={(e) => setLogin(e.target.value)} />
//         </label>

//         <label>
//           Пароль
//           <input
//             type="password"
//             required
//             minLength={6}
//             value={password}
//             onChange={(e) => setPassword(e.target.value)}
//           />
//         </label>

//         <label className="checkbox-label">
//           <input
//             type="checkbox"
//             checked={consent}
//             onChange={(e) => setConsent(e.target.checked)}
//           />
//           Согласен на обработку персональных данных
//         </label>

//         <button className="button button-primary full-button" type="submit">
//           Создать аккаунт
//         </button>

//         {message && <p className="success-message">{message}</p>}

//         <p className="auth-bottom">
//           Уже есть аккаунт? <Link href="/login">Войти</Link>
//         </p>
//       </form>
//     </div>
//   );
// }


