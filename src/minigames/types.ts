import type { FC } from "react";
import type { z } from "zod";
import type { Item, MiniGameType, Tier } from "../content/types";

export type HintLevel = 0 | 1 | 2 | 3;
export type AnswerResult = { correct: boolean; errorTag?: string };

export type MiniGameProps<P> = {
  item: Item & { payload: P };
  tier: Tier;
  /** 3 = làm mẫu: plugin làm nổi bật đáp án đúng (data-hint="true"). */
  hintLevel: HintLevel;
  onAnswer(r: AnswerResult): void;
};

/** Plugin chỉ hiển thị và chấm một câu — không biết gì về sao, sương mù hay phần thưởng. */
export interface MiniGamePlugin<P = unknown> {
  type: MiniGameType;
  payloadSchema: z.ZodType<P>;
  Component: FC<MiniGameProps<P>>;
}
