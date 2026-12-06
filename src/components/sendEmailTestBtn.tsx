"use client";

import { Button } from "@/components/ui/button";
import { sendDeadlineReminderEmails } from "@/lib/notifications/notification-handler";
import { useState } from "react";

export function SendEmailButton() {
    const [loading, setLoading] = useState(false);

    async function handleSendEmail() {
        try {
            setLoading(true);

            await sendDeadlineReminderEmails();

        } catch (error) {
            console.error(error);
            alert("Failed to send test email.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <Button
            onClick={handleSendEmail}
            disabled={loading}
        >
            {loading ? "Sending..." : "Send Email Test"}
        </Button>
    );
}