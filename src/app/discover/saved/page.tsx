import { redirect } from "next/navigation";

export default function LegacySavedSearchesRedirect() {
  redirect("/searches");
}
