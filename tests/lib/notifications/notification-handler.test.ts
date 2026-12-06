import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { sendDeadlineReminderEmails } from "@/lib/notifications/notification-handler";

// Shared mocks for Supabase
const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  invoke: vi.fn(),
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: mocks.getUser,
    },
    from: mocks.from,
    functions: {
      invoke: mocks.invoke,
    },
  }),
}));

const savedPlan = {
  generatedAt: "2026-08-20T12:00:00Z",
  creditLimit: 2.5,
  unschedulable: [],
  terms: [
    {
      term: 1,
      courses: ["MATH-1100", "COMP-1410"],
    },
    {
      term: 2,
      courses: ["COMP-2000"],
    },
  ],
};

const testCourses = [
  {
    id: "course-1",
    course_code: "MATH-1100",
    course_name: "Calculus",
    credits: 0.5,
    status: "not_started",
    prerequisites: [],
    class_days: [],
    class_start: null,
    class_end: null,
  },
  {
    id: "course-2",
    course_code: "COMP-1410",
    course_name: "Computer Science",
    credits: 0.5,
    status: "not_started",
    prerequisites: [],
    class_days: [],
    class_start: null,
    class_end: null,
  },
  {
    id: "course-3",
    course_code: "COMP-2000",
    course_name: "Future Course",
    credits: 0.5,
    status: "not_started",
    prerequisites: [],
    class_days: [],
    class_start: null,
    class_end: null,
  },
];

describe("sendDeadlineReminderEmails", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-14T12:00:00Z"));

    mocks.getUser.mockResolvedValue({
      data: {
        user: {
          id: "test-user-123",
          user_metadata: {
            first_name: "Test",
          },
        },
      },
      error: null,
    });

    mocks.from.mockImplementation((table: string) => {
      if (table === "student_courses") {
        return {
          select: () => ({
            eq: async () => ({
              data: testCourses,
              error: null,
            }),
          }),
        };
      }

      if (table === "student_settings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  saved_plan: savedPlan,
                  deadline_notifications_enabled: true,
                },
                error: null,
              }),
            }),
          }),
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    });

    mocks.invoke.mockResolvedValue({
      data: { success: true },
      error: null,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("sends a registration email seven days before the registration deadline", async () => {
    const result = await sendDeadlineReminderEmails();
    expect(mocks.invoke).toHaveBeenCalledTimes(1);
    expect(mocks.invoke).toHaveBeenCalledWith(
      "notification-handler",
      {
        body: expect.objectContaining({
          subject: "Fall 2026 Registration Deadline Approaching",
        }),
      }
    );

    const registrationEmail = mocks.invoke.mock.calls[0][1].body;
    expect(registrationEmail.html).toContain("Hello! This is an automated email sent by GradPath.");
    expect(registrationEmail.html).toContain("2026-09-21");

    expect(registrationEmail.html).toContain("MATH-1100");
    expect(registrationEmail.html).toContain("Calculus");
    expect(registrationEmail.html).toContain("COMP-1410");
    expect(registrationEmail.html).toContain("Computer Science");
    expect(registrationEmail.html).toContain("COMP-2000");

    expect(result).toEqual({
      success: true,
      remindersSent: 1,
      results: [
        {
          term: "Fall 2026",
          type: "registration",
          courses: ["MATH-1100", "COMP-1410", "COMP-2000"],
        },
      ],
    });
  });

  it("sends a drop email seven days before the drop deadline", async () => {
    vi.setSystemTime(new Date("2026-10-30T12:00:00Z"));
    const result = await sendDeadlineReminderEmails();

    expect(mocks.invoke).toHaveBeenCalledTimes(1);
    expect(mocks.invoke).toHaveBeenCalledWith(
      "notification-handler",
      {body: expect.objectContaining({subject: "Fall 2026 Course Drop Deadline Approaching"})}
    );

    const dropEmail = mocks.invoke.mock.calls[0][1].body;

    expect(dropEmail.html).toContain("Hello! This is an automated email sent by GradPath.");
    expect(dropEmail.html).toContain("2026-11-06");
    expect(dropEmail.html).toContain("MATH-1100");
    expect(dropEmail.html).toContain("COMP-1410");
    expect(dropEmail.html).toContain("COMP-2000");

    expect(result).toEqual({
      success: true,
      remindersSent: 1,
      results: [
        {
          term: "Fall 2026",
          type: "drop",
          courses: ["MATH-1100", "COMP-1410", "COMP-2000"],
        },
      ],
    });
  });

  it("does not send emails when deadline notifications are disabled", async () => {
    mocks.from.mockImplementation((table: string) => {
      if (table === "student_settings") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  saved_plan: savedPlan,
                  deadline_notifications_enabled: false,
                },
                error: null
              }),
            }),
          }),
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    });

    const result = await sendDeadlineReminderEmails();

    expect(mocks.invoke).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: true,
      remindersSent: 0,
      results: [],
      reason: "Deadline notifications are disabled.",
    });
  });

  it("throws an error if the Edge Function fails", async () => {
    mocks.invoke.mockResolvedValue({
      data: null,
      error: new Error("Email sending failed")
    });

    await expect(sendDeadlineReminderEmails()).rejects.toThrow("Email sending failed");
  });

  it("throws an error if the Edge Function does not report success", async () => {
    mocks.invoke.mockResolvedValue({data: { success: false }, error: null});
    await expect(sendDeadlineReminderEmails()).rejects.toThrow("Failed to send registration reminder.");
  });

  it("does not send emails when the user is not logged in", async () => {
    mocks.getUser.mockResolvedValue({data: { user: null }, error: null});

    await expect(sendDeadlineReminderEmails()).rejects.toThrow("You must be logged in.");
    expect(mocks.invoke).not.toHaveBeenCalled();
  });
});
