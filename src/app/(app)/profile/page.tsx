import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { ChangeNotificationsForm }from "@/components/profile/change-notifications-form";
import { ChangeEmailForm } from "@/components/profile/change-email-form";
import { ChangePasswordForm } from "@/components/profile/change-password-form";
import { PlanningSettingsForm } from "@/components/profile/planning-settings-form";
import { ProfileDetailsForm } from "@/components/profile/profile-details-form";
import { changeEmail, changePassword } from "@/lib/auth/actions";
import { DEFAULT_CREDIT_LIMIT } from "@/lib/planner/generate-plan";
import { savePlanningSettings, saveProfileDetails, saveNotificationSettings } from "@/lib/settings/actions";
import { createClient } from "@/lib/supabase/server";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";

import { SendEmailButton } from "@/components/sendEmailTestBtn";

// the student's profile, planning settings and account settings (us-11)
export default async function ProfilePage() {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login");
    }

    const { data: settings, error } = await supabase
        .from("student_settings")
        .select("full_name, school, program, credit_limit, credits_to_graduate, deadline_notifications_enabled")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Failed to load profile: ", error);
    }


    return (
        <PageContainer>
            <PageHeader
                title="Profile"
                description="Your details, planning preferences and account settings."
            />

            <ProfileSection title="Profile and planning" description="Used to personalise your plan.">
                {error ? (
                    <Alert variant="destructive" className="lg:col-span-2">
                        <AlertDescription>
                            Unable to load your profile. Please try again.
                        </AlertDescription>
                    </Alert>
                ) : (
                    <>
                        <SettingsCard
                            title="Your details"
                            description="So your plan reflects your school and program."
                        >
                            <ProfileDetailsForm
                                action={saveProfileDetails}
                                fullName={settings?.full_name ?? ""}
                                school={settings?.school ?? ""}
                                program={settings?.program ?? ""}
                            />
                        </SettingsCard>

                        <SettingsCard
                            title="Planning"
                            description="Used when your academic plan is generated."
                        >
                            <PlanningSettingsForm
                                action={savePlanningSettings}
                                creditLimit={Number(settings?.credit_limit ?? DEFAULT_CREDIT_LIMIT)}
                                creditsToGraduate={
                                    settings?.credits_to_graduate == null
                                        ? null
                                        : Number(settings.credits_to_graduate)
                                }
                            />
                        </SettingsCard>
                    </>
                )}
            </ProfileSection>

            <ProfileSection title="Account" description="How you sign in to Grad Path.">
                <SettingsCard
                    title="Email"
                    description="We send a confirmation link to the new address before it changes.">
                    <ChangeEmailForm action={changeEmail} email={user.email ?? ""} />
                </SettingsCard>

                <SettingsCard
                    title="Password"
                    description="Enter your current password to set a new one.">
                    <ChangePasswordForm action={changePassword} />
                </SettingsCard>

                <SettingsCard
                    title="Notifications"
                    description="Remind yourself of upcoming deadlines.">

                    <ChangeNotificationsForm
                        action={saveNotificationSettings}
                        enabled={settings?.deadline_notifications_enabled ?? false}
                    />

                    <SendEmailButton />

                </SettingsCard>
            </ProfileSection>
        </PageContainer>
    );
}

// a titled row of settings cards; two equal-height columns on wide screens
function ProfileSection({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: ReactNode;
}) {
    return (
        <section className="flex flex-col gap-3">
            <div>
                <h2 className="text-base font-semibold">{title}</h2>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">{children}</div>
        </section>
    );
}

// fills its grid cell and keeps the form's submit button pinned to the bottom,
// so buttons line up across cards in the same row
function SettingsCard({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: ReactNode;
}) {
    return (
        <Card className="h-full">
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col [&>form]:flex-1 [&>form>button[type=submit]]:mt-auto">
                {children}
            </CardContent>
        </Card>
    );
}
