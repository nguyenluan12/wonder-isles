import type { Tier } from "../content/types";

export function tierForAge(age: number): Tier {
  if (age <= 5) return "mam";
  if (age <= 7) return "choi";
  return "tan";
}
