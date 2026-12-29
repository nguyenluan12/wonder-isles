import type { MiniGameType } from "../content/types";
import { withPassage } from "./shared/Passage";
import { dragMatchPlugin } from "./drag-match";
import { floatSinkLabPlugin } from "./float-sink-lab";
import { listenChoosePlugin } from "./listen-choose";
import { memoryFlipPlugin } from "./memory-flip";
import { magnetLabPlugin } from "./magnet-lab";
import { lightLabPlugin } from "./light-lab";
import { connectDotsPlugin } from "./connect-dots";
import { soundLabPlugin } from "./sound-lab";
import { multipleChoicePlugin } from "./multiple-choice";
import { numberInputPlugin } from "./number-input";
import { orderSequencePlugin } from "./order-sequence";
import { sortBinsPlugin } from "./sort-bins";
import { rulerReadPlugin } from "./ruler-read";
import { spotHazardPlugin } from "./spot-hazard";
import { thermometerReadPlugin } from "./thermometer-read";
import { patternNextPlugin } from "./pattern-next";
import { clockSetPlugin } from "./clock-set";
import { moneyPayPlugin } from "./money-pay";
import { tapCountPlugin } from "./tap-count";
import { traceLetterPlugin } from "./trace-letter";
import { numberLinePlugin } from "./number-line";
import { spellWordPlugin } from "./spell-word";
import { circuitLabPlugin } from "./circuit-lab";
import { fractionShadePlugin } from "./fraction-shade";
import { pickAllPlugin } from "./pick-all";
import { balanceScalePlugin } from "./balance-scale";
import { shapeBuildPlugin } from "./shape-build";
import { safePathPlugin } from "./safe-path";
import { hundredChartPlugin } from "./hundred-chart";
import { bodyMapPlugin } from "./body-map";
import { meltLabPlugin } from "./melt-lab";
import { placeItPlugin } from "./place-it";
import { toneMarkPlugin } from "./tone-mark";
import { pictureGraphPlugin } from "./picture-graph";
import { areaGridPlugin } from "./area-grid";
import { shadowLabPlugin } from "./shadow-lab";
import { compassMapPlugin } from "./compass-map";
import { calendarReadPlugin } from "./calendar-read";
import { shareEqualPlugin } from "./share-equal";
import { sizeOrderPlugin } from "./size-order";
import { spotDifferencePlugin } from "./spot-difference";
import { codePathPlugin } from "./code-path";
import { wordSearchPlugin } from "./word-search";
import { tenFramePlugin } from "./ten-frame";
import { gridCopyPlugin } from "./grid-copy";
import { punctuatePlugin } from "./punctuate";
import { absorbLabPlugin } from "./absorb-lab";
import { clapSyllablesPlugin } from "./clap-syllables";
import { paintItPlugin } from "./paint-it";
import type { MiniGamePlugin } from "./types";

/** Thêm kiểu chơi mới: tạo thư mục plugin và thêm một dòng ở đây. */
const PLUGINS = {
  "multiple-choice": multipleChoicePlugin,
  "number-input": numberInputPlugin,
  "drag-match": dragMatchPlugin,
  "order-sequence": orderSequencePlugin,
  "listen-choose": listenChoosePlugin,
  "float-sink-lab": floatSinkLabPlugin,
  "sort-bins": sortBinsPlugin,
  "memory-flip": memoryFlipPlugin,
  "magnet-lab": magnetLabPlugin,
  "light-lab": lightLabPlugin,
  "connect-dots": connectDotsPlugin,
  "sound-lab": soundLabPlugin,
  "spot-hazard": spotHazardPlugin,
  "ruler-read": rulerReadPlugin,
  "thermometer-read": thermometerReadPlugin,
  "pattern-next": patternNextPlugin,
  "clock-set": clockSetPlugin,
  "money-pay": moneyPayPlugin,
  "tap-count": tapCountPlugin,
  "trace-letter": traceLetterPlugin,
  "number-line": numberLinePlugin,
  "spell-word": spellWordPlugin,
  "circuit-lab": circuitLabPlugin,
  "fraction-shade": fractionShadePlugin,
  "pick-all": pickAllPlugin,
  "balance-scale": balanceScalePlugin,
  "shape-build": shapeBuildPlugin,
  "safe-path": safePathPlugin,
  "hundred-chart": hundredChartPlugin,
  "body-map": bodyMapPlugin,
  "melt-lab": meltLabPlugin,
  "place-it": placeItPlugin,
  "tone-mark": toneMarkPlugin,
  "picture-graph": pictureGraphPlugin,
  "area-grid": areaGridPlugin,
  "shadow-lab": shadowLabPlugin,
  "compass-map": compassMapPlugin,
  "calendar-read": calendarReadPlugin,
  "share-equal": shareEqualPlugin,
  "size-order": sizeOrderPlugin,
  "spot-difference": spotDifferencePlugin,
  "code-path": codePathPlugin,
  "word-search": wordSearchPlugin,
  "ten-frame": tenFramePlugin,
  "grid-copy": gridCopyPlugin,
  punctuate: punctuatePlugin,
  "absorb-lab": absorbLabPlugin,
  "clap-syllables": clapSyllablesPlugin,
  "paint-it": paintItPlugin,
} satisfies { [K in MiniGameType]: MiniGamePlugin<never> | MiniGamePlugin<any> };

const WRAPPED = Object.fromEntries(Object.entries(PLUGINS).map(([type, plugin]) => [type, withPassage(plugin as unknown as MiniGamePlugin<unknown>)])) as Record<MiniGameType, MiniGamePlugin<unknown>>;

export function getPlugin(type: MiniGameType): MiniGamePlugin<unknown> {
  return WRAPPED[type];
}
