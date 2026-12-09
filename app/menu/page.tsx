import { getDishes } from "@/lib/queries";
import MenuView from "./MenuView";

export const dynamic = "force-dynamic"; // всегда свежие данные из БД

export default async function MenuPage() {
  const dishes = await getDishes();
  return <MenuView dishes={dishes} />;
}