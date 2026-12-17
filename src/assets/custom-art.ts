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
  "hi-tu-quan-ao": svg(
    `<rect x="5" y="4" width="22" height="24" rx="2" fill="#b45309" stroke="#78350f" stroke-width="1.2"/>` +
      `<path d="M5 6.5h22" stroke="#78350f" stroke-width="1"/>` +
      `<rect x="7" y="8" width="8.4" height="17.5" rx="1" fill="#f59e0b" stroke="#92400e" stroke-width=".8"/>` +
      `<rect x="16.6" y="8" width="8.4" height="17.5" rx="1" fill="#f59e0b" stroke="#92400e" stroke-width=".8"/>` +
      `<circle cx="14" cy="16.5" r="1" fill="#fde68a" stroke="#78350f" stroke-width=".5"/>` +
      `<circle cx="18" cy="16.5" r="1" fill="#fde68a" stroke="#78350f" stroke-width=".5"/>` +
      `<path d="M9.5 11.5c1.2-1 2.6-1 3.8 0M19 11.5c1.2-1 2.6-1 3.8 0" stroke="#fde68a" stroke-width=".9" fill="none" stroke-linecap="round"/>` +
      `<path d="M7 28v2M25 28v2" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M4 4.2 16 1.5l12 2.7z" fill="#92400e"/>`,
  ),
  "hi-xich-du": svg(
    `<path d="M4 30 9 4M28 30 23 4" stroke="#b45309" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M7 4h18" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M12 5v15M20 5v15" stroke="#64748b" stroke-width="1.2"/>` +
      `<rect x="10" y="19.5" width="12" height="2.6" rx="1.2" fill="#ef4444" stroke="#991b1b" stroke-width=".6"/>`,
  ),
  "hi-bap-benh": svg(
    `<path d="M13 27h6l-3-8z" fill="#f59e0b" stroke="#b45309" stroke-width="1"/>` +
      `<path d="M2 23.5 30 15" stroke="#3b82f6" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M5 20v-3M27 13v-3" stroke="#1e3a8a" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M3.5 17h3M25.5 10h3" stroke="#1e3a8a" stroke-width="1.6" stroke-linecap="round"/>`,
  ),
  "shape-circle": svg(`<circle cx="16" cy="16" r="12" fill="#3b82f6" stroke="#1d4ed8" stroke-width="2"/>`),
  "shape-square": svg(`<rect x="5" y="5" width="22" height="22" rx="2" fill="#f97316" stroke="#c2410c" stroke-width="2"/>`),
  "shape-triangle": svg(`<path d="M16 4 29 27H3z" fill="#ef4444" stroke="#b91c1c" stroke-width="2" stroke-linejoin="round"/>`),
};

// Hải đăng mini ở Ao cá dùng chung hình hải đăng vẽ tay.
CUSTOM_ART["hi-hai-dang"] = CUSTOM_ART.lighthouse;
