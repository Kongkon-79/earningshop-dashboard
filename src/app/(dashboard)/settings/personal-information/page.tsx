import { BackendProfileError } from "@/lib/backend-profile";
import { getDashboardProfile, getDashboardUser } from "@/lib/dashboard-auth";
import PersonalInformationForm, { ProfileLoadError } from "./_components/personal-information-form";

export default async function PersonalInformationPage() {
  const user = await getDashboardUser();

  try {
    const profile = await getDashboardProfile();
    if (!profile) return <ProfileLoadError />;
    return <PersonalInformationForm initialProfile={profile} readOnly={!["admin", "superadmin"].includes(user.role)} />;
  } catch (error) {
    const status = error instanceof BackendProfileError ? error.status : undefined;
    return <ProfileLoadError status={status} />;
  }
}
