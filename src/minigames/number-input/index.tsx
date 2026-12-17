import { useCallback, useEffect, useState } from "react";
import { NumberInputPayloadSchema } from "../../content/payloads";
import type { NumberInputPayload } from "../../content/types";
import { VisualRow } from "../../shell/components/VisualRow";
import type { MiniGamePlugin, MiniGameProps } from "../types";

const MAX_DIGITS = 6;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"];

function NumberInput({ item, hintLevel, onAnswer }: MiniGameProps<NumberInputPayload>) {
  const { visuals, expression, answer, errorTags } = item.payload;
  const [entry, setEntry] = useState("");
  const [shake, setShake] = useState(false);

  const submit = useCallback(() => {
    if (entry === "") return;
    const value = Number(entry);
    if (value === answer) {
      onAnswer({ correct: true });
      return;
    }
    const tag = errorTags?.find((t) => t.value === value)?.tag;
    onAnswer(tag ? { correct: false, errorTag: tag } : { correct: false });
    setEntry("");
    setShake(true);
  }, [entry, answer, errorTags, onAnswer]);

  const press = useCallback(
    (key: string) => {
      setShake(false);
      if (key === "OK") submit();
      else if (key === "⌫") setEntry((e) => e.slice(0, -1));
      else setEntry((e) => (e.length < MAX_DIGITS ? (e === "0" ? key : e + key) : e));
    },
    [submit],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("⌫");
      else if (e.key === "Enter") press("OK");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const [before, after] = expression ? expression.split("?") : ["", ""];

  return (
    <div className="minigame">
      {visuals && <VisualRow visuals={visuals} />}
      <div className="number-display">
        {before && <span>{before}</span>}
        <span className={`number-box ${shake ? "shake" : ""}`}>
          <span data-testid="number-entry">{entry}</span>
          {entry === "" && hintLevel >= 3 && (
            <span className="number-hint" data-testid="number-hint" data-hint="true">
              {answer}
            </span>
          )}
        </span>
        {after && <span>{after}</span>}
      </div>
      <div className="keypad">
        {KEYS.map((k) => (
          <button type="button" key={k} className={`key ${k === "OK" ? "key-ok" : ""}`} onClick={() => press(k)}>
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}

export const numberInputPlugin: MiniGamePlugin<NumberInputPayload> = {
  type: "number-input",
  payloadSchema: NumberInputPayloadSchema,
  Component: NumberInput,
};
