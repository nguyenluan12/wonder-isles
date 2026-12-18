import { Asset } from "./Asset";

// Sóng nhỏ, chu kỳ 16 đơn vị → lượn đều khi kéo dài theo chiều ngang.
const WAVE_PATH = `M0 20 ${Array.from({ length: 25 }, (_, i) => `Q${i * 16 + 8} 8 ${i * 16 + 16} 20`).join(" ")}`;

/** Biển động: các lớp sóng trượt, mây trôi, thuyền nhấp nhô, cá heo nhảy. Chỉ trang trí (CSS animation, tắt khi giảm chuyển động). */
export function SeaBackground() {
  const wave = (y: number, opacity: number, cls: string) => (
    <svg className={`sea-wave ${cls}`} viewBox="0 0 400 40" preserveAspectRatio="none" style={{ top: `${y}%`, opacity }} aria-hidden>
      <path d={WAVE_PATH} fill="none" stroke="#ffffff" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
  return (
    <div className="sea-bg" aria-hidden>
      {[10, 26, 42, 58, 74, 90].map((y, i) => (
        <span key={y}>{wave(y, 0.22 + (i % 3) * 0.08, i % 2 ? "wave-b" : "wave-a")}</span>
      ))}
      {/* bóng mây trôi trên mặt biển, cùng nhịp với mây */}
      <span className="sea-cloud-shadow" style={{ top: "16%", animationDuration: "48s" }} />
      <span className="sea-cloud-shadow" style={{ top: "52%", animationDuration: "64s", animationDelay: "-30s" }} />
      <span className="sea-cloud" style={{ top: "4%", animationDuration: "48s" }}>
        <Asset k="ui-cloud" size="xl" decorative />
      </span>
      <span className="sea-cloud" style={{ top: "38%", animationDuration: "64s", animationDelay: "-30s" }}>
        <Asset k="ui-cloud" size="lg" decorative />
      </span>
      <span className="sea-boat">
        <Asset k="boat" size="lg" decorative />
      </span>
      {/* hải âu: hai nét cung vỗ cánh, bay ngang trời */}
      <span className="sea-gull" style={{ top: "14%", animationDuration: "26s" }} />
      <span className="sea-gull sea-gull-2" style={{ top: "22%", animationDuration: "34s", animationDelay: "-12s" }} />
      <span className="sea-dolphin">
        <Asset k="ui-dolphin" size="lg" decorative />
      </span>
      {[12, 34, 58, 81].map((x, i) => (
        <span key={x} className="sea-sparkle" style={{ left: `${x}%`, top: `${20 + ((i * 23) % 60)}%`, animationDelay: `${i * 0.7}s` }} />
      ))}
    </div>
  );
}
