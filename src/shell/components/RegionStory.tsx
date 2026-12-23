import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { assetDef, guardianKey } from "../../assets/theme";
import { playSfx } from "../../platform/sfx";
import { companionOf, useActive, useAutoSpeak } from "../hooks";
import { Asset } from "./Asset";
import { Companion } from "./Companion";
import { GuardianFace } from "./GuardianFace";

const key = (profileId: string, regionId: string) => `qdtt-story-${profileId}-${regionId}`;

/** Đã xem truyện mở đầu của vùng chưa (chỉ là tiện ích giao diện trên máy này, không đồng bộ). */
export function storySeen(profileId: string, regionId: string): boolean {
  try {
    return localStorage.getItem(key(profileId, regionId)) === "1";
  } catch {
    return true;
  }
}

function markSeen(profileId: string, regionId: string) {
  try {
    localStorage.setItem(key(profileId, regionId), "1");
  } catch {
    /* bỏ qua: không lưu được thì lần sau kể lại */
  }
}

/**
 * Truyện mở đầu 3 cảnh khi bé lần đầu tới một vùng: thú giới thiệu vùng đang chìm trong sương,
 * Hộ Vệ tự giới thiệu, thú rủ bé lên đường thắp sáng hải đăng. Có giọng đọc cho từng cảnh.
 */
export function RegionStory({ regionId, regionName, onDone }: { regionId: string; regionName: string; onDone: () => void }) {
  const { t, i18n } = useTranslation();
  const { profile, progress } = useActive();
  const [step, setStep] = useState(0);
  const guardian = assetDef(guardianKey(regionId)).label;
  // Hộ Vệ nói thêm một câu riêng của vùng (nếu có) giữa lời chào và lời thách đấu.
  const own = i18n.exists(`story.region.${regionId}`) ? t(`story.region.${regionId}`) : null;
  const guardianLine = own
    ? `${t("story.guardianIntro", { guardian, region: regionName })} ${own} ${t("story.guardianDare")}`
    : t("story.guardian", { guardian, region: regionName });
  const lines = [t("story.arrive", { region: regionName }), guardianLine, t("story.go")];
  const speaker = step === 1 ? "guardian" : "companion";
  useAutoSpeak(lines[step], "vi-VN", `${regionId}-${step}`);
  const last = step === lines.length - 1;

  return (
    <div className="overlay region-story" role="dialog" aria-modal="true" aria-label={t("story.title", { region: regionName })}>
      <motion.div className="story-card" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <div className={`story-stage story-${step}`} aria-hidden>
          <span className="story-fog" />
          <motion.span className="story-guardian" animate={{ opacity: step === 0 ? 0.25 : 1, scale: step === 1 ? 1.12 : 1, filter: step === 0 ? "blur(3px)" : "blur(0px)" }}>
            <GuardianFace regionId={regionId} size="xxl" mood={step === 1 ? "proud" : "idle"} decorative />
          </motion.span>
          {last && (
            <motion.span className="story-light" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <Asset k="lighthouse" size="xl" decorative />
            </motion.span>
          )}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={step} className={`story-line speaker-${speaker}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {speaker === "companion" ? (
              <Companion {...companionOf(profile, progress)} size="md" mood={last ? "cheer" : "wow"} message={lines[step]} />
            ) : (
              <p className="guardian-say story-guardian-say">{lines[step]}</p>
            )}
          </motion.div>
        </AnimatePresence>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            playSfx("tap");
            if (!last) return setStep(step + 1);
            markSeen(profile.id, regionId);
            onDone();
          }}
        >
          {last ? t("story.start") : t("story.next")}
        </button>
      </motion.div>
    </div>
  );
}
