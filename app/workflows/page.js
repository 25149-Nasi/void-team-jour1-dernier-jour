import { redirect } from "next/navigation";

// /workflows → première étape du parcours.
export default function WorkflowsIndex() {
  redirect("/workflows/rh");
}
