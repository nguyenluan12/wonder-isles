/** Hình vẽ tay (SVG) cho những thứ bộ Fluent không có hoặc cần rõ hơn. Ưu tiên hơn ART khi trùng khóa. */
const svg = (body: string, view = "0 0 32 32") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" aria-hidden="true">${body}</svg>`;

export const CUSTOM_ART: Record<string, string> = {
  lighthouse: svg(
    `<path d="M11 29h10l-1.6-17h-6.8z" fill="#f8fafc" stroke="#475569" stroke-width="1"/>` +
      `<path d="M11.6 22.5h8.8l.4 4h-9.6zM12.5 15h7l.3 3.5h-7.6z" fill="#ef4444"/>` +
      `<rect x="11.5" y="9" width="9" height="3.5" rx="1" fill="#334155"/>` +
      `<rect x="13" y="5.5" width="6" height="4" rx="1" fill="#facc15" stroke="#334155" stroke-width="1"/>` +
      `<path d="M12 5.5 16 2l4 3.5z" fill="#334155"/>` +
      `<path d="M9 30h14" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/>`,
  ),
  "shape-circle": svg(`<circle cx="16" cy="16" r="12" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2"/>`),
  "shape-square": svg(`<rect x="5" y="5" width="22" height="22" rx="2" fill="#f97316" stroke="#c2410c" stroke-width="2"/>`),
  "shape-triangle": svg(`<path d="M16 4 29 27H3z" fill="#ef4444" stroke="#b91c1c" stroke-width="2" stroke-linejoin="round"/>`),
};
