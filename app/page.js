import { redirect } from "next/navigation";

// Page racine : l'application commence à l'accueil des workflows FLOW.
export default function Home() {
  redirect("/workflows");
}
