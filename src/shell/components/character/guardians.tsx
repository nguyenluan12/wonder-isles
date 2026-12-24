/**
 * Hộ Vệ vẽ tay: một khung linh vật thân tròn (khung 120×120, đất y≈114) + đặc điểm riêng từng con
 * (tai, mõm/mỏ, sừng, hoa văn, xúc tu, thân rô-bốt). Mắt/miệng dùng chung parts.tsx với thú đồng hành.
 * Biểu cảm theo trận: idle (tự tin), proud (đỡ được đòn), hurt (nhăn tịt khi trúng), dizzy (mắt xoắn),
 * happy (chịu thua, cười vẫy tay).
 */
import { useId, type ReactNode } from "react";
import { Brows, Defs, Eye, mirror, Mouth, paint, Shine, type Palette } from "./parts";

export type GuardianMood = "idle" | "proud" | "hurt" | "dizzy" | "happy";

type Def = {
  p: Palette;
  ears?: "round" | "point" | "tuft" | "crest" | "floppy";
  snout?: "muzzle" | "beak" | "long" | "none";
  horn?: "unicorn" | "ossicones" | "antenna";
  spots?: boolean;
  tentacles?: boolean;
  robot?: boolean;
  whiskers?: boolean;
  /** Đầu trắng (đại bàng). */
  hood?: boolean;
  /** Cánh dơi (màng cánh có gân) sau lưng. */
  wings?: boolean;
  /** Kính tròn (Cú Thông Thái). */
  glasses?: boolean;
  /** Mũ tốt nghiệp có tua (Cáo Học Giả). */
  cap?: boolean;
  /** Tai màu sẫm và quầng mắt (Gấu Trúc). */
  panda?: boolean;
  /** Khăn len đỏ quàng cổ, một vạt buông xuống (Chim Cánh Cụt). */
  scarf?: boolean;
  /** Mai rùa khum sau lưng, hoa văn lục giác (Rùa Vàng). */
  shell?: boolean;
  /** Trái tim nhỏ trên bụng (Cún Bông). */
  heart?: boolean;
};

/** Tai cụp bên trái: mọc từ đỉnh đầu, rủ xuống sát má. */
const EAR_FLOPPY = "M40 26 C24 20 10 30 10 50 C10 64 18 72 26 66 C32 60 34 46 46 32 Z";

/** Cánh dơi bên trái: từ vai xòe ra, mép dưới lượn sóng ba múi. */
const BAT_WING = "M30 60 C20 46 8 38 1 40 C4 50 3 58 0 66 C6 64 11 68 12 74 C16 70 21 72 22 78 C25 74 28 74 31 76 Z";

const pal = (body: string, light: string, shade: string, line: string, belly: string, accent: string, accentLine: string, iris: string): Palette => ({
  body, light, shade, line, belly, bellyLine: shade, accent, accentLine, extra: accent, extraLight: light, cheek: "#fb7185", iris,
});

/** Theo id vùng (khóa `guardian-<vùng>` trong theme). */
export const GUARDIANS: Record<string, Def> = {
  "rung-cong-tru": { p: pal("#b7793f", "#e6b07a", "#7c4a1e", "#3b1f0b", "#fde7c2", "#f4a3a8", "#9f4d55", "#7c2d12"), ears: "round", snout: "muzzle" },
  "bo-cau-hoi": { p: pal("#f5f0ff", "#ffffff", "#c9b8f5", "#4c3a85", "#fff7fb", "#f9a8d4", "#be185d", "#8b5cf6"), ears: "point", snout: "muzzle", horn: "unicorn" },
  "cho-cang": { p: pal("#22c55e", "#86efac", "#15803d", "#14532d", "#fef08a", "#fb923c", "#c2410c", "#0f172a"), ears: "crest", snout: "beak" },
  "ho-chim-noi": { p: pal("#65a30d", "#a3e635", "#3f6212", "#1a2e05", "#ecfccb", "#fef9c3", "#a16207", "#ca8a04"), snout: "long" },
  "nui-nhan-chia": { p: pal("#92400e", "#d97706", "#5b2a08", "#2b1404", "#fde68a", "#facc15", "#a16207", "#b45309"), snout: "beak", hood: true },
  "thung-lung-nam-cham": { p: pal("#94a3b8", "#e2e8f0", "#64748b", "#1e293b", "#cbd5e1", "#ef4444", "#991b1b", "#22d3ee"), snout: "none", horn: "antenna", robot: true },
  "vuon-thu": { p: pal("#facc15", "#fef08a", "#ca8a04", "#713f12", "#fef9c3", "#b45309", "#78350f", "#78350f"), ears: "point", snout: "muzzle", horn: "ossicones", spots: true },
  "bai-hinh-khoi": { p: pal("#f472b6", "#fbcfe8", "#db2777", "#6b0f3a", "#fce7f3", "#c084fc", "#7e22ce", "#7e22ce"), snout: "none", tentacles: true },
  "xuong-anh-sang": { p: pal("#4f46e5", "#a5b4fc", "#3730a3", "#1e1b4b", "#e0e7ff", "#fbbf24", "#b45309", "#fbbf24"), ears: "tuft", snout: "beak" },
  "doi-am-thanh": { p: pal("#6d28d9", "#c4b5fd", "#4c1d95", "#1e0b3a", "#ede9fe", "#f472b6", "#9d174d", "#facc15"), ears: "point", snout: "muzzle", wings: true },
  // Cú đọc sách (mắt vàng, mào lông) và Cáo đỏ (mõm dài, ria) của Đảo Chữ Việt.
  "lang-chu-cai": { p: pal("#a16207", "#facc15", "#713f12", "#3b2405", "#fef3c7", "#f97316", "#9a3412", "#f59e0b"), ears: "tuft", snout: "beak", glasses: true },
  "pho-tu-ngu": { p: pal("#ea580c", "#fdba74", "#9a3412", "#431407", "#fff7ed", "#e11d48", "#881337", "#166534"), ears: "point", snout: "muzzle", whiskers: true, cap: true },
  // Ong Vần Vè (vàng, đốm nâu, râu) và Gấu Thủ Thư đeo kính.
  "vuon-van": { p: pal("#eab308", "#fde047", "#a16207", "#3f2a04", "#fef9c3", "#78350f", "#451a03", "#f97316"), horn: "antenna", snout: "muzzle", spots: true },
  "thu-vien-truyen": { p: pal("#92400e", "#d6a06b", "#78350f", "#2b1405", "#fde7c8", "#f472b6", "#9d174d", "#16a34a"), ears: "round", snout: "muzzle", glasses: true },
  // Gấu Trúc Bác Sĩ (Vườn Cơ Thể) và Rô-bốt Đèn Giao Thông (Phố An Toàn).
  "vuon-co-the": { p: pal("#f8fafc", "#ffffff", "#cbd5e1", "#1e293b", "#ffffff", "#334155", "#0f172a", "#7c2d12"), ears: "round", snout: "muzzle", panda: true },
  "pho-an-toan": { p: pal("#facc15", "#fef08a", "#ca8a04", "#422006", "#fef9c3", "#ef4444", "#991b1b", "#22c55e"), snout: "none", horn: "antenna", robot: true },
  // Mèo Bán Hàng đội mũ (Chợ Đồng Hồ).
  "cho-dong-ho": { p: pal("#fdba74", "#ffedd5", "#ea580c", "#431407", "#fff7ed", "#2563eb", "#1e3a8a", "#15803d"), ears: "point", snout: "muzzle", whiskers: true, cap: true },
  // Hải Ly Thợ Mộc: nâu cam, tai tròn, ria, kính bảo hộ (Xưởng Thước Đo).
  "xuong-thuoc-do": { p: pal("#b45309", "#f59e0b", "#78350f", "#2b1405", "#fde68a", "#0ea5e9", "#075985", "#1e293b"), ears: "round", snout: "muzzle", whiskers: true, glasses: true },
  // Gà Trống gáy sáng: thân cam, mào đỏ, mỏ vàng (Làng Của Em).
  // Chim Cánh Cụt quàng khăn len: thân xanh than, bụng trắng, mỏ cam (Vườn Nhiệt Độ).
  "vuon-nhiet-do": { p: pal("#334155", "#64748b", "#1e293b", "#0f172a", "#f8fafc", "#f97316", "#9a3412", "#0f172a"), snout: "beak", scarf: true },
  "lang-cua-em": { p: pal("#f97316", "#fdba74", "#c2410c", "#431407", "#fef3c7", "#dc2626", "#7f1d1d", "#1e293b"), ears: "crest", snout: "beak" },
  // Sóc Rừng tai chỏm lông (Rừng Thiên Nhiên).
  "rung-thien-nhien": { p: pal("#c2410c", "#fb923c", "#9a3412", "#431407", "#fed7aa", "#65a30d", "#3f6212", "#451a03"), ears: "tuft", snout: "muzzle", whiskers: true },
  // Ếch Kể Chuyện đội mũ tốt nghiệp (Góc Truyện Tranh).
  // Gấu Koala Cô Giáo: xám bạc, tai tròn lông trắng, đeo kính (Lớp Học Vui).
  // Rùa Vàng (Kim Quy) mai xanh ngọc: thân vàng, không tai, mỏ tù (Sân Đình Câu Đố).
  "san-dinh-cau-do": { p: pal("#eab308", "#fde68a", "#a16207", "#3f2a04", "#fef9c3", "#22c55e", "#14532d", "#78350f"), snout: "muzzle", shell: true },
  // Cún Bông: lông kem, tai cụp nâu, trái tim trên bụng (Nhà Cây Bạn Bè).
  "nha-cay-ban-be": { p: pal("#fde7c8", "#fff7ed", "#e0b98a", "#5b3a1a", "#fffaf2", "#b7793f", "#5b3a1a", "#5b3a1a"), ears: "floppy", snout: "muzzle", heart: true },
  "lop-hoc-vui": { p: pal("#94a3b8", "#e2e8f0", "#64748b", "#1e293b", "#f8fafc", "#f9a8d4", "#9d174d", "#1e293b"), ears: "round", snout: "muzzle", glasses: true },
  "goc-truyen": { p: pal("#22c55e", "#bbf7d0", "#15803d", "#052e16", "#f0fdf4", "#f472b6", "#9d174d", "#facc15"), spots: true, cap: true },
  "nha-cua-em": { p: pal("#fb923c", "#fed7aa", "#c2410c", "#431407", "#fff7ed", "#f9a8d4", "#be185d", "#16a34a"), ears: "point", snout: "muzzle", whiskers: true },
};

/** Bộ đề tự soạn (`bo-de-*`) dùng chung Kỳ Lân của Đảo Của Em. */
const artId = (regionId: string) => (regionId.startsWith("bo-de-") ? "bo-cau-hoi" : regionId);
export const hasGuardianArt = (regionId: string) => artId(regionId) in GUARDIANS;

const S = 2.6;
const BODY = "M60 20 C88 20 104 40 104 66 C104 94 86 112 60 112 C34 112 16 94 16 66 C16 40 32 20 60 20 Z";
const ROBOT = "M26 24 L94 24 Q106 24 106 36 L106 100 Q106 112 94 112 L26 112 Q14 112 14 100 L14 36 Q14 24 26 24 Z";
const EAR_POINT = "M26 44 L28 10 L52 28 Z";
const EAR_TUFT = "M32 34 L22 6 L48 26 Z";
const ARM = "M20 74 C10 76 6 86 10 92 C14 96 20 92 24 86 Z";

function HurtEyes({ p, x1, x2, y }: { p: Palette; x1: number; x2: number; y: number }) {
  const d = (x: number, dir: number) => `M${x - 7 * dir} ${y - 6} L${x + 5 * dir} ${y} L${x - 7 * dir} ${y + 6}`;
  return <path className="g-eyes-hurt" d={`${d(x1, 1)} ${d(x2, -1)}`} stroke={p.line} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
}

function DizzyEyes({ p, x1, x2, y }: { p: Palette; x1: number; x2: number; y: number }) {
  const spiral = (x: number) => `M${x - 1} ${y} a1.5 1.5 0 1 1 3 0 a3 3 0 1 1 -6 0 a4.5 4.5 0 1 1 9 0 a6 6 0 1 1 -12 0`;
  return (
    <g className="g-eyes-dizzy" stroke={p.line} strokeWidth={2.2} fill="#fff" strokeLinecap="round">
      <circle cx={x1} cy={y} r={9} />
      <circle cx={x2} cy={y} r={9} />
      <path d={`${spiral(x1)} ${spiral(x2)}`} fill="none" />
    </g>
  );
}

export function GuardianArt({ regionId, mood = "idle" }: { regionId: string; mood?: GuardianMood }) {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = `g${raw}`;
  const def = GUARDIANS[artId(regionId)];
  if (!def) return null;
  const { p } = def;
  const u = paint(id);
  const eyeY = def.robot ? 58 : 56;
  const [x1, x2] = def.robot ? [44, 76] : [45, 75];
  const face = mood === "hurt" ? "wow" : mood === "dizzy" ? "sad" : mood === "happy" ? "cheer" : mood === "proud" ? "cheer" : "idle";
  let eyes: ReactNode;
  if (mood === "hurt") eyes = <HurtEyes p={p} x1={x1} x2={x2} y={eyeY} />;
  else if (mood === "dizzy") eyes = <DizzyEyes p={p} x1={x1} x2={x2} y={eyeY} />;
  else
    eyes = (
      <>
        <Eye id={id} p={p} cx={x1} cy={eyeY} r={9.5} mood={mood === "happy" ? "cheer" : "idle"} />
        <Eye id={id} p={p} cx={x2} cy={eyeY} r={9.5} mood={mood === "happy" ? "cheer" : "idle"} />
        <Brows p={p} x1={x1} x2={x2} y={eyeY} r={9.5} mood={mood === "proud" ? "cast" : "idle"} />
      </>
    );
  const mouthY = def.snout === "muzzle" ? 80 : def.robot ? 84 : 82;

  return (
    <svg viewBox="0 -6 120 126" className="guardian-art" data-mood={mood} aria-hidden="true">
      <Defs id={id} p={p} />
      <ellipse cx={60} cy={115} rx={36} ry={5} fill="#0f172a22" />
      <g className="g-body">
        {def.wings && (
          <g fill={p.shade} stroke={p.line} strokeWidth={S} strokeLinejoin="round">
            <g className="g-wing-l">
              <path d={BAT_WING} />
              <path d="M28 60 L4 44 M27 64 L5 64 M28 68 L15 72" fill="none" strokeWidth={1.4} opacity={0.6} />
            </g>
            <g className="g-wing-r">
              <path d={mirror(BAT_WING)} />
              <path d={mirror("M28 60 L4 44 M27 64 L5 64 M28 68 L15 72")} fill="none" strokeWidth={1.4} opacity={0.6} />
            </g>
          </g>
        )}
        {def.shell && (
          <g className="g-shell" stroke={p.line} strokeWidth={S} strokeLinejoin="round">
            <path d="M3 98 C-2 40 26 4 60 4 C94 4 122 40 117 98 C112 104 8 104 3 98 Z" fill={p.accent} />
            {/* vân mai: các ô quanh viền ló ra sau thân */}
            <g fill="none" stroke={p.accentLine} strokeWidth={2.2} strokeLinecap="round">
              <path d="M60 4 L60 20 M34 10 L40 24 M86 10 L80 24 M14 30 L24 38 M106 30 L96 38 M5 58 L16 60 M115 58 L104 60 M5 84 L18 84 M115 84 L102 84" />
            </g>
          </g>
        )}
        {/* tai / mào / sừng phía sau thân */}
        {def.ears === "round" && (
          <g fill={def.panda ? p.accent : u("body")} stroke={p.line} strokeWidth={S}>
            <circle cx={30} cy={30} r={13} />
            <circle cx={90} cy={30} r={13} />
            <circle cx={30} cy={30} r={6.5} fill={u("accent")} stroke="none" />
            <circle cx={90} cy={30} r={6.5} fill={u("accent")} stroke="none" />
          </g>
        )}
        {(def.ears === "point" || def.ears === "tuft") && (
          <g fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round">
            <path d={def.ears === "point" ? EAR_POINT : EAR_TUFT} />
            <path d={mirror(def.ears === "point" ? EAR_POINT : EAR_TUFT)} />
            {def.ears === "point" && (
              <g fill={u("accent")} stroke="none">
                <path d="M31 38 L32 18 L46 29 Z" />
                <path d={mirror("M31 38 L32 18 L46 29 Z")} />
              </g>
            )}
          </g>
        )}
        {def.ears === "crest" && (
          <g fill="#ef4444" stroke={p.line} strokeWidth={2} strokeLinejoin="round">
            <path d="M56 24 C50 12 50 4 54 -2 C58 6 60 14 60 22 Z" />
            <path d="M60 22 C62 10 66 2 72 0 C70 8 66 16 64 24 Z" />
            <path d="M52 26 C44 18 40 12 40 6 C48 10 52 16 56 24 Z" />
          </g>
        )}
        {def.horn === "ossicones" && (
          <g stroke={p.line} strokeWidth={S}>
            <path d="M46 26 L42 6 M74 26 L78 6" strokeLinecap="round" />
            <circle cx={42} cy={5} r={5} fill={p.accent} />
            <circle cx={78} cy={5} r={5} fill={p.accent} />
          </g>
        )}
        {def.horn === "antenna" && (
          <g stroke={p.line} strokeWidth={S}>
            <path d="M60 24 L60 6" />
            <circle className="g-antenna" cx={60} cy={4} r={6} fill={u("accent")} />
          </g>
        )}
        {/* xúc tu bạch tuộc */}
        {def.tentacles &&
          [24, 40, 60, 80, 96].map((x, i) => (
            <path
              key={x}
              className="g-tentacle"
              style={{ animationDelay: `${i * -0.25}s` }}
              d={`M${x - 7} 96 C${x - 8} 108 ${x - 2} 116 ${x + 6} 114 C${x + 2} 110 ${x + 2} 104 ${x + 7} 96 Z`}
              fill={u("body")}
              stroke={p.line}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
          ))}
        {/* chân */}
        {!def.tentacles &&
          [42, 78].map((x) => <ellipse key={x} cx={x} cy={111} rx={11} ry={5.5} fill={u("body")} stroke={p.line} strokeWidth={S} />)}
        {/* tay (tay phải vẫy khi chịu thua) */}
        <g className="g-arm-l">
          <path d={ARM} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
        </g>
        <g className="g-arm-r">
          <path d={mirror(ARM)} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
        </g>
        {/* thân */}
        <path d={def.robot ? ROBOT : BODY} fill={u("body")} stroke={p.line} strokeWidth={S} strokeLinejoin="round" />
        {!def.robot && <ellipse cx={60} cy={90} rx={27} ry={19} fill={u("belly")} opacity={0.9} />}
        {def.scarf && (
          <g className="g-scarf" stroke={p.line} strokeWidth={2} strokeLinejoin="round">
            <path d="M74 92 L80 111 L89 108 L82 90 Z" fill="#dc2626" />
            <path d="M31 84 Q60 97 89 84 L89 93 Q60 106 31 93 Z" fill="#dc2626" />
            <path d="M42 90 L42 98 M52 93 L52 101 M62 94 L62 102 M72 93 L72 101 M82 89 L82 97" stroke="#fecaca" strokeWidth={1.6} opacity={0.8} />
          </g>
        )}
        <Shine x={40} y={36} rx={10} ry={5} />
        {def.ears === "floppy" && (
          <g className="g-ears-floppy" fill={p.accent} stroke={p.line} strokeWidth={S} strokeLinejoin="round">
            <path d={EAR_FLOPPY} />
            <path d={mirror(EAR_FLOPPY)} />
          </g>
        )}
        {def.heart && (
          <path className="g-heart" d="M60 108 C52 103 48 99 49.5 95.5 C51 92 57 92 60 96 C63 92 69 92 70.5 95.5 C72 99 68 103 60 108 Z" fill="#f43f5e" stroke={p.line} strokeWidth={2} strokeLinejoin="round" />
        )}
        {def.hood && (
          <path d="M17 72 C14 36 36 21 60 21 C84 21 106 36 103 72 C94 62 84 60 74 66 L60 58 L46 66 C36 60 26 62 17 72 Z" fill="#f8fafc" stroke={p.line} strokeWidth={1.6} strokeLinejoin="round" />
        )}
        {def.spots && (
          <g fill={p.accent} opacity={0.75}>
            <ellipse cx={30} cy={70} rx={6} ry={5} />
            <ellipse cx={92} cy={62} rx={5} ry={6} />
            <ellipse cx={86} cy={88} rx={6} ry={4.5} />
            <ellipse cx={36} cy={94} rx={5} ry={4} />
            <ellipse cx={72} cy={34} rx={4.5} ry={3.5} />
          </g>
        )}
        {def.horn === "unicorn" && (
          <>
            <path d="M28 40 C22 26 32 14 46 18 C40 24 38 32 40 40 Z" fill="#f9a8d4" stroke={p.line} strokeWidth={2} />
            <path d="M54 24 L60 -4 L66 24 Z" fill="#fde047" stroke="#a16207" strokeWidth={2} strokeLinejoin="round" />
            <path d="M56 16 L64 13 M57 9 L63 6" stroke="#a16207" strokeWidth={1.6} />
          </>
        )}
        {def.robot && <rect x={28} y={40} width={64} height={52} rx={12} fill="#0f172a" stroke={p.line} strokeWidth={2} />}
        {def.cap && (
          <g className="g-cap" strokeLinejoin="round">
            <path d="M40 26 Q60 16 80 26 L80 33 Q60 25 40 33 Z" fill="#1e293b" stroke={p.line} strokeWidth={2} />
            <path d="M60 2 L98 14 L60 26 L22 14 Z" fill="#334155" stroke={p.line} strokeWidth={2} />
            <path d="M60 6 L88 14 L60 22" fill="none" stroke="#64748b" strokeWidth={1.4} />
            <circle cx={60} cy={14} r={2.6} fill={p.accent} />
            <path className="g-tassel" d="M60 14 L90 17 L90 32" fill="none" stroke={p.accent} strokeWidth={2.2} strokeLinecap="round" />
            <path d="M87 31 L93 31 L94 40 L86 40 Z" fill={p.accent} stroke={p.accentLine} strokeWidth={1.2} />
          </g>
        )}
        {/* mõm / mỏ */}
        {def.snout === "muzzle" && (
          <>
            <ellipse cx={60} cy={76} rx={16} ry={12} fill={u("belly")} stroke={p.shade} strokeWidth={1.6} />
            <ellipse cx={60} cy={70} rx={5} ry={3.6} fill={p.line} />
          </>
        )}
        {def.snout === "long" && (
          <>
            <path d="M30 72 C30 62 90 62 90 72 C90 86 30 86 30 72 Z" fill={u("belly")} stroke={p.line} strokeWidth={S} />
            <g fill={p.line}>
              <ellipse cx={52} cy={67} rx={2} ry={1.4} />
              <ellipse cx={68} cy={67} rx={2} ry={1.4} />
            </g>
            <path d="M36 78 L40 83 L44 78 L48 83 L52 78 L56 83 L60 78 L64 83 L68 78 L72 83 L76 78 L80 83 L84 78" fill="#fff" stroke={p.line} strokeWidth={1.4} strokeLinejoin="round" />
          </>
        )}
        {def.whiskers && (
          <path d="M40 76 L22 72 M40 80 L22 82 M80 76 L98 72 M80 80 L98 82" stroke={p.line} strokeWidth={1.6} strokeLinecap="round" />
        )}
        {/* mắt + miệng */}
        <g className="g-face">
          {def.robot && mood !== "hurt" && mood !== "dizzy" ? (
            <g fill="#22d3ee">
              {mood === "happy" ? (
                <path d="M36 60 Q44 50 52 60 M68 60 Q76 50 84 60" stroke="#22d3ee" strokeWidth={4} fill="none" strokeLinecap="round" />
              ) : (
                <>
                  <rect x={36} y={50} width={16} height={14} rx={4} />
                  <rect x={68} y={50} width={16} height={14} rx={4} />
                </>
              )}
            </g>
          ) : (
            <>
              {def.panda && (
                <g fill={p.accent}>
                  <ellipse cx={x1} cy={eyeY + 1} rx={13} ry={15} transform={`rotate(25 ${x1} ${eyeY + 1})`} />
                  <ellipse cx={x2} cy={eyeY + 1} rx={13} ry={15} transform={`rotate(-25 ${x2} ${eyeY + 1})`} />
                </g>
              )}
              {eyes}
            </>
          )}
          {def.glasses && (
            <g className="g-glasses" fill="#ffffff22" stroke={p.line} strokeWidth={2.4}>
              <circle cx={x1} cy={eyeY} r={13.5} />
              <circle cx={x2} cy={eyeY} r={13.5} />
              <path d={`M${x1 + 13.5} ${eyeY - 2} Q60 ${eyeY - 7} ${x2 - 13.5} ${eyeY - 2}`} fill="none" />
              <path d={`M${x1 - 13} ${eyeY - 4} L18 ${eyeY - 8} M${x2 + 13} ${eyeY - 4} L102 ${eyeY - 8}`} fill="none" strokeLinecap="round" />
            </g>
          )}
          {def.snout === "beak" ? (
            <g className="g-beak" data-open={mood === "hurt" || mood === "happy" || mood === "proud" || undefined}>
              <path d="M52 70 Q60 64 68 70 Q66 80 60 86 Q54 80 52 70 Z" fill={u("accent")} stroke={p.line} strokeWidth={2} strokeLinejoin="round" />
              {(mood === "hurt" || mood === "happy" || mood === "proud") && <path d="M54 76 Q60 80 66 76" stroke={p.line} strokeWidth={1.8} fill="none" />}
            </g>
          ) : def.robot ? (
            <rect x={44} y={74} width={32} height={mood === "hurt" ? 12 : 6} rx={3} fill="#22d3ee" opacity={0.9} />
          ) : def.snout === "long" ? null : (
            <Mouth p={p} x={60} y={mouthY} mood={face} />
          )}
        </g>
      </g>
    </svg>
  );
}
