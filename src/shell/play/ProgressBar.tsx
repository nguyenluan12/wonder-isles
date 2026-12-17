/** Thanh tiến độ dày kiểu Duolingo: vệt sáng chạy dọc, rực lên khi đang có chuỗi đúng liên tiếp. */
export function ProgressBar({ value, total, combo, label }: { value: number; total: number; combo: number; label: string }) {
  const pct = total > 0 ? Math.min(100, (value / total) * 100) : 0;
  return (
    <div
      className="progress-bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={value}
      data-combo={combo >= 3 ? "true" : undefined}
    >
      <span className="progress-fill" style={{ width: `${pct}%` }}>
        <span className="progress-gloss" />
      </span>
    </div>
  );
}
