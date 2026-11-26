import { redirect } from "next/navigation";

export default function LegacyPersonalInformationPage() {
  redirect("/settings/personal-information");
}
