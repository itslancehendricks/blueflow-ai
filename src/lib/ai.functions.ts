import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  EMAIL_SCHEMA,
  EMAIL_SYSTEM,
  MEETING_SCHEMA,
  MEETING_SYSTEM,
  PLAN_SCHEMA,
  PLAN_SYSTEM,
  runStructured,
} from "./ai.server";
import {
  emailDraftSchema,
  emailInputSchema,
  meetingSummarySchema,
  planModeSchema,
  planTaskSchema,
} from "./types";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const planAdviceSchema = z.object({
  order: z.array(z.object({ id: z.string(), note: z.string() })),
  tips: z.array(z.string()),
});

export const writeEmail = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        input: emailInputSchema.extend({
          instructions: z.string().trim().min(1).max(4000),
          recipient: z.string().max(120),
        }),
        senderName: z.string().max(120),
        avoidSubject: z.string().max(300),
      })
      .parse(data),
  )
  .handler(({ data }) =>
    runStructured({
      system: EMAIL_SYSTEM,
      name: "email_draft",
      schema: EMAIL_SCHEMA,
      parse: (value) => emailDraftSchema.parse(value),
      user: [
        `Tone: ${data.input.tone}`,
        `Audience: ${data.input.audience}`,
        `Recipient name: ${data.input.recipient.trim() || "not given, use a placeholder"}`,
        `Sender name: ${data.senderName.trim() || "not given, use [Your name]"}`,
        data.avoidSubject
          ? `This is a second attempt. Take a clearly different angle and wording from the earlier draft, whose subject was: "${data.avoidSubject}"`
          : "",
        `What the email must say:\n"""\n${data.input.instructions}\n"""`,
      ]
        .filter(Boolean)
        .join("\n"),
    }),
  );

export const summariseMeeting = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z.object({ notes: z.string().trim().min(1).max(20000), today: dateSchema }).parse(data),
  )
  .handler(({ data }) =>
    runStructured({
      system: MEETING_SYSTEM,
      name: "meeting_summary",
      schema: MEETING_SCHEMA,
      parse: (value) => meetingSummarySchema.parse(value),
      user: `Today's date: ${data.today}\n\nMeeting notes:\n"""\n${data.notes}\n"""`,
    }),
  );

export const advisePlan = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        tasks: z
          .array(
            planTaskSchema.extend({
              title: z.string().trim().min(1).max(200),
              deadline: z.union([dateSchema, z.literal("")]),
              hours: z.number().min(0.25).max(40),
            }),
          )
          .min(1)
          .max(30),
        mode: planModeSchema,
        today: dateSchema,
      })
      .parse(data),
  )
  .handler(({ data }) =>
    runStructured({
      system: PLAN_SYSTEM,
      name: "plan_advice",
      schema: PLAN_SCHEMA,
      parse: (value) => planAdviceSchema.parse(value),
      user: [
        `Today's date: ${data.today}`,
        `Plan type: ${data.mode}`,
        "Tasks:",
        ...data.tasks.map(
          (t) =>
            `- id ${t.id} | "${t.title}" | priority ${t.priority} | ${t.hours} h | deadline ${t.deadline || "none"}`,
        ),
      ].join("\n"),
    }),
  );
