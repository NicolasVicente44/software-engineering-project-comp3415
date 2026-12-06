import { createClient } from "@/lib/supabase/client";
import { buildDeadlineReminders } from "./upcoming-deadlines";
import { RegisterDeadlineEmail, DropDeadlineEmail } from "./email-templates";
import { parseSavedPlan, type StudentCourse } from "@/lib/planner/saved-plan";

export async function sendDeadlineReminderEmails() {
  const supabase = createClient();
  const {data: { user }, error: userError} = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("You must be logged in.");

  const { data: settings, error: settingsError } = await supabase
    .from("student_settings")
    .select("saved_plan, deadline_notifications_enabled")
    .eq("user_id", user.id)
    .maybeSingle();

  if (settingsError) throw settingsError;

  //dont send if notifications are disabled
  if (!settings?.deadline_notifications_enabled) {
    return {
      success: true,
      remindersSent: 0,
      results: [],
      reason: "Deadline notifications are disabled.",
    };
  }

  const savedPlan = parseSavedPlan(settings.saved_plan);
  if (!savedPlan) { throw new Error("No valid saved plan was found.");}

  const { data: courses, error: coursesError } = await supabase
    .from("student_courses")
    .select(
      "id, course_name, course_code, credits, status, prerequisites, class_days, class_start, class_end"
    )
    .eq("user_id", user.id);

  if (coursesError) throw coursesError;

  // test variable for triggering deadlines on certain dates. remove when done testing
  //const testDate = new Date("2026-10-30T08:00:00Z");

  const reminders = buildDeadlineReminders((courses ?? []) as StudentCourse[]);
  const results = [];

  for (const reminder of reminders) {
    const email =
      reminder.type === "registration"
        ? RegisterDeadlineEmail({
            firstName: user.user_metadata?.first_name,
            termName: reminder.termName,
            deadlineDate: reminder.date,
            courses: reminder.courses.map((course) => ({
              course_name: course.course_name ?? "Unnamed course",
              course_code: course.course_code,
            })),
          })
        : DropDeadlineEmail({
            firstName: user.user_metadata?.first_name,
            termName: reminder.termName,
            deadlineDate: reminder.date,
            courses: reminder.courses.map((course) => ({
              course_name: course.course_name ?? "Unnamed course",
              course_code: course.course_code,
            })),
          });

    const { data, error } = await supabase.functions.invoke(
      "notification-handler",
      { body: email }
    );

    if (error) throw error;
    if (!data?.success) {throw new Error(`Failed to send ${reminder.type} reminder.`);}

    results.push({term: reminder.termName, type: reminder.type, courses: reminder.courses.map((course) => course.course_code)});
  }

  return { success: true, remindersSent: results.length, results};
}
