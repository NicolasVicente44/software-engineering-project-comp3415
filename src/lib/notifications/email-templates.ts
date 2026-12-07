type DeadlineEmailProps = {
  firstName?: string;
  termName: string;
  deadlineDate: string;
  courses: {
    course_name: string;
    course_code: string;
  }[];
};

export function RegisterDeadlineEmail({termName, deadlineDate, courses}: DeadlineEmailProps) {
  return {
    subject: `${termName} Registration Deadline Approaching`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Registration Deadline Approaching</h2>
        <p>Hello! This is an automated email sent by GradPath.</p>
        <p>The registration deadline for ${termName} is approaching. Past the deadline, you will be unable to register any more courses for the Term.</p>
        <p><strong>Deadline:</strong> ${deadlineDate}</p>
        <h3>Your courses for this term:</h3>
        <ul>
          ${courses.map(course => `
            <li>
              ${course.course_code} - ${course.course_name ?? "Unnamed course"}
            </li>
          `).join("")}
        </ul>
        <p>Please make sure your registration is finalized before the deadline.</p>
      </div>
    `
  };
}

export function DropDeadlineEmail({termName, deadlineDate, courses}: DeadlineEmailProps) {
  return {
    subject: `${termName} Course Drop Deadline Approaching`,
    html: `
      <div style="font-family: Arial, sans-serif;">
        <h2>Course Drop Deadline Approaching</h2>
        <p>Hello! This is an automated email sent by GradPath.</p>
        <p>The drop deadline for ${termName} is approaching. Past the deadline, you will be unable to drop courses from the term.</p>
        <p><strong>Deadline:</strong> ${deadlineDate}</p>
        <h3>Your courses for this term:</h3>
        <ul>
          ${courses.map(course => `
            <li>
              ${course.course_code} - ${course.course_name ?? "Unnamed course"}
            </li>
          `).join("")}
        </ul>
        <p>Please review your courses before the deadline.</p>
      </div>
    `
  };
}
