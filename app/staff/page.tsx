import { Suspense } from "react";
import { requireStaff } from "@/lib/guards";
import { ROLES } from "@/lib/roles";

const PLANNED: Record<string, string> = {
  [ROLES.sysadmin]: "назначение ролей сотрудникам",
  [ROLES.analyst]: "сбор и просмотр аналитики",
  [ROLES.technologist]: "блюда, цены и промокоды",
};

async function StaffContent() {
  const s = await requireStaff(); // любой сотрудник
  const planned = s.role ? PLANNED[s.role] : undefined;

  return (
    <div className="page-container">
      <div className="page-heading">
        <span className="eyebrow">КАБИНЕТ СОТРУДНИКА</span>
        <h1>{s.name}</h1>
        <p>Роль: {s.role || "не назначена"}</p>
      </div>
      <div className="form-card">
        <p>
          {planned
            ? `Раздел «${planned}» появится на следующем этапе.`
            : "Для этой роли пока нет интерфейса. Обратитесь к системному администратору."}
        </p>
      </div>
    </div>
  );
}

export default function StaffPage() {
  return (
    <Suspense fallback={<div className="page-container"><p className="empty-message">Загружаем…</p></div>}>
      <StaffContent />
    </Suspense>
  );
}