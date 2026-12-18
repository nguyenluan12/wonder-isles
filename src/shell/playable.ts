import type { Item, ListenChoosePayload } from "../content/types";
import { canSpeak } from "../platform/audio";

/** Máy này chơi được câu không: câu "nghe rồi chọn" cần giọng đọc đúng ngôn ngữ (thiếu giọng thì bé chỉ thấy chữ). */
export function playableHere(item: Item): boolean {
  if (item.minigame === "listen-choose") return canSpeak((item.payload as ListenChoosePayload).lang);
  return true;
}
