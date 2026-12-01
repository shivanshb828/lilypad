"use client";

import { Field, Input, Textarea } from "@/components/ui";
import type { StepProps } from "./types";

export function BasicsStep({ form }: StepProps) {
  const { register, formState, watch } = form;
  const title = watch("title") ?? "";
  const description = watch("description") ?? "";
  return (
    <div className="grid gap-6">
      <Field
        label="Title"
        required
        hint={`${title.length}/90. Say what and where: "Private room on Gayley Ave, across from campus".`}
        error={formState.errors.title?.message}
      >
        {(c) => (
          <Input
            {...c}
            {...register("title")}
            maxLength={90}
            autoComplete="off"
            placeholder="Sunny 2-bed on Kelton Ave, 8 min walk to UCLA"
          />
        )}
      </Field>
      <Field
        label="Description"
        required
        hint={`${description.length}/1200. Rooms, light, the building, the commute, who you are. At least 60 characters.`}
        error={formState.errors.description?.message}
      >
        {(c) => (
          <Textarea
            {...c}
            {...register("description")}
            rows={7}
            maxLength={1200}
            placeholder="Top-floor two-bedroom with a west-facing living room and a full kitchen. Each room has a queen bed and a desk. I am going home for the summer; the building is mostly other students."
          />
        )}
      </Field>
    </div>
  );
}
