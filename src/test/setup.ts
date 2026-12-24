import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import "fake-indexeddb/auto";
import { afterEach } from "vitest";
import "../i18n";
import { loadItemBanks } from "../content/bank";

afterEach(() => cleanup());

// Ngân hàng câu tải động ở app thật; trong test nạp sẵn để mọi test đọc `subject.items` như trước.
await loadItemBanks();
