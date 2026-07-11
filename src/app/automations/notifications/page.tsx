import { redirect } from "next/navigation";

export default function AutomationNotificationsRedirectPage() {
  redirect("/notifications?category=AUTOMATION");
}
