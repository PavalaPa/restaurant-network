import Link from "next/link";

export default function AdminNav({ active }: { active: "orders" | "stop" }) {
  return (
    <div className="admin-tabs">
      <Link href="/admin" className={active === "orders" ? "active" : ""}>Заказы и брони</Link>
      <Link href="/admin/stop" className={active === "stop" ? "active" : ""}>Стоп-лист</Link>
    </div>
  );
}