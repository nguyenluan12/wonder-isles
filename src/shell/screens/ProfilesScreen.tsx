import { motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { useGame } from "../../state/GameProvider";
import { SeaBackground } from "../components/SeaBackground";
import { CompanionArt } from "../components/CompanionArt";
import { Asset } from "../components/Asset";
import { compareVietnameseNames } from "../../lib/names";

const CLASS_SIZE = 6;

export function ProfilesScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const all = useGame((s) => s.profiles);
  // Nhiều hồ sơ (lớp học): xếp theo tên như danh sách lớp để bé dễ tìm mình; ít hồ sơ (gia đình): giữ thứ tự tạo.
  const profiles = all.length > CLASS_SIZE ? [...all].sort((a, b) => compareVietnameseNames(a.name, b.name)) : all;
  const selectProfile = useGame((s) => s.selectProfile);

  const open = async (id: string) => {
    await selectProfile(id);
    navigate("/map");
  };

  return (
    <main className="screen screen-center sea">
      <SeaBackground />
      <h1 className="game-title" aria-label={t("app.title")}>
        <Asset k="ui-island" size="xl" decorative />
        {t("app.title")
          .split(" ")
          .map((word, i) => (
            <motion.span
              key={i}
              className="title-word"
              aria-hidden
              initial={{ y: -60, opacity: 0, rotate: -10 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 12, delay: 0.1 + i * 0.12 }}
            >
              {word}
            </motion.span>
          ))}
      </h1>
      <p className="tagline">{t("app.tagline")}</p>
      {profiles.length > 0 && <h2>{t("profiles.whoIsPlaying")}</h2>}
      <div className="profile-grid" data-many={profiles.length > CLASS_SIZE ? "true" : undefined}>
        {profiles.map((p) => (
          <motion.button
            type="button"
            key={p.id}
            className="profile-card"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", delay: 0.5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => open(p.id)}
          >
            <span className="profile-avatar">
              <CompanionArt species={p.companionSpecies} stage={1} />
            </span>
            <span className="profile-name">{p.name}</span>
          </motion.button>
        ))}
        <button type="button" className="profile-card profile-add" onClick={() => navigate("/new")}>
          <span className="profile-avatar"><Asset k="ui-plus" size="xl" decorative /></span>
          <span className="profile-name">{t("profiles.add")}</span>
        </button>
      </div>
      <button type="button" className="link-btn" onClick={() => navigate("/parent")}>
        <Asset k="ui-family" size="sm" decorative /> {t("profiles.parent")}
      </button>
    </main>
  );
}
