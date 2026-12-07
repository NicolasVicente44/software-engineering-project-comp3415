"use client";

import { useActionState, useState } from "react";
import type { SettingsState } from "@/lib/settings/actions";

import { FormFeedback } from "@/components/auth/form-feedback";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

type ChangeNotificationsFormProps = { action: (previousState: SettingsState, formData: FormData, ) => Promise<SettingsState>;
  enabled: boolean;
};

export function ChangeNotificationsForm ({ action, enabled,}: ChangeNotificationsFormProps) {
  const initialState: SettingsState = {};

  const [state, formAction, pending] = useActionState( action, initialState,);
  const [checked, setChecked] = useState(enabled);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Checkbox
            id="deadline_notifications_enabled"
            checked={checked}
            onCheckedChange={(value) => { setChecked(value === true); }}
        />
        <input type="hidden" name="deadline_notifications_enabled" value={checked ? "on" : ""} />

        <label htmlFor="deadline_notifications_enabled">
          Course deadline notifications
        </label>
      </div>

      <FormFeedback state={state} />

      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        className="self-start"
      >
        {pending ? "Saving..." : "Save Notifications"}
      </Button>
    </form>
  );
}