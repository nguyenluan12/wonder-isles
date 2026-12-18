import type { RoomId } from "../../../core/home";
import { Asset } from "../Asset";

/**
 * Lớp "sự sống" của khung cảnh (chỉ trang trí, không chạm được): nắng + bụi lấp lánh trong nhà,
 * mây trôi + bướm ngoài vườn/sân chơi, cá nhảy + gợn sóng ở ao. Giảm chuyển động → CSS tắt animation.
 */
export function Ambient({ room, night = false }: { room: RoomId; night?: boolean }) {
  const outdoor = room === "garden" || room === "playground" || room === "pond";
  return (
    <div className={`ambient ambient-${room}`} data-night={night || undefined} aria-hidden>
      {night && <span className="amb-dark" />}
      {night && outdoor && STARS.map(([x, y, d], i) => <span key={`s${i}`} className="amb-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
      {outdoor ? (
        <>
          <span className="amb-cloud" style={{ top: "6%", animationDuration: "38s" }} />
          <span className="amb-cloud amb-cloud-small" style={{ top: "16%", animationDuration: "52s", animationDelay: "-20s" }} />
          {room === "pond" ? (
            <>
              <span className="amb-fish" style={{ left: "38%", top: "76%" }}>
                <Asset k="fish" size="sm" decorative />
              </span>
              <span className="amb-fish" style={{ left: "62%", top: "84%", animationDelay: "-2.6s" }}>
                <Asset k="fish" size="sm" decorative />
              </span>
              <span className="amb-ripple" style={{ left: "38%", top: "78%" }} />
              <span className="amb-ripple" style={{ left: "62%", top: "86%", animationDelay: "-2.6s" }} />
            </>
          ) : night ? (
            FIREFLIES.map(([x, y, d], i) => <span key={i} className="amb-firefly" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)
          ) : (
            <>
              <span className="amb-fly" style={{ left: "20%", top: "46%" }}>
                <Asset k="butterfly" size="sm" decorative />
              </span>
              <span className="amb-fly amb-fly-2" style={{ left: "70%", top: "38%", animationDelay: "-4s" }}>
                <Asset k="butterfly" size="sm" decorative />
              </span>
            </>
          )}
        </>
      ) : (
        <>
          {room !== "attic" && <span className={night ? "amb-beam amb-moonbeam" : "amb-beam"} />}
          {DUST.map(([x, y, d], i) => (
            <span key={i} className="amb-dust" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />
          ))}
        </>
      )}
    </div>
  );
}

/** Bụi lấp lánh: x%, y%, trễ (s). */
const DUST: readonly [number, number, number][] = [
  [14, 30, 0], [26, 52, 1.4], [38, 24, 2.6], [52, 44, 0.8], [66, 28, 3.2], [78, 50, 2], [88, 34, 4],
];

/** Sao trên trời đêm ngoài vườn: x%, y%, trễ (s). */
const STARS: readonly [number, number, number][] = [
  [8, 6, 0], [22, 14, 1.1], [35, 4, 0.4], [48, 12, 2], [61, 5, 1.6], [74, 15, 0.7], [87, 8, 2.4], [94, 20, 1.3],
];
/** Đom đóm: x%, y%, trễ (s). */
const FIREFLIES: readonly [number, number, number][] = [
  [14, 62, 0], [28, 74, 1.2], [44, 58, 2.1], [58, 80, 0.6], [72, 64, 1.7], [86, 76, 2.8],
];
