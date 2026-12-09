import { getRestaurants } from "@/lib/queries";
import ReservationForm from "./ReservationForm";

export const dynamic = "force-dynamic";

export default async function ReservationsPage() {
  return <ReservationForm restaurants={await getRestaurants()} />;
}