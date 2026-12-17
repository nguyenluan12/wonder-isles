import type { z } from "zod";
import { PAYLOAD_SCHEMAS } from "./payloads";
import { ItemSchema, LessonSchema } from "./schema";
import type { Item, Lesson } from "./types";

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

function formatIssues(error: z.ZodError, where: string): string {
  const issues = error.issues.map((i) => `${i.path.join(".") || "(root)"} ${i.message}`);
  return `${where}: ${issues.join("; ")}`;
}

function idOf(input: unknown): string {
  if (typeof input === "object" && input !== null && "id" in input) {
    return String((input as { id: unknown }).id);
  }
  return "(unknown)";
}

export function validateItem(input: unknown): ValidationResult<Item> {
  const base = ItemSchema.safeParse(input);
  if (!base.success) return { ok: false, error: formatIssues(base.error, idOf(input)) };
  const payload = PAYLOAD_SCHEMAS[base.data.minigame].safeParse(base.data.payload);
  if (!payload.success) {
    return { ok: false, error: formatIssues(payload.error, `${base.data.id}.payload`) };
  }
  return { ok: true, value: base.data };
}

export function validateLesson(input: unknown): ValidationResult<Lesson> {
  const base = LessonSchema.safeParse(input);
  if (!base.success) return { ok: false, error: formatIssues(base.error, idOf(input)) };
  for (const step of base.data.steps) {
    if (step.type !== "try") continue;
    const r = validateItem(step.item);
    if (!r.ok) return { ok: false, error: `${base.data.id}: ${r.error}` };
  }
  return { ok: true, value: base.data };
}
