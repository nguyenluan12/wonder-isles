import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";
import { ACCESSORIES } from "../../core/shop";
import { playSfx } from "../../platform/sfx";
import { useGame } from "../../state/GameProvider";
import { Asset } from "../components/Asset";
import { Burst } from "../components/Burst";
import { Companion } from "../components/Companion";
import { Counter, TopBar } from "../components/TopBar";
import { companionOf, useActive } from "../hooks";

export function ShopScreen() {
  const { t } = useTranslation();
  // Vào từ tủ quần áo trong nhà thì quay lại đúng căn phòng đó.
  const from = (useLocation().state as { back?: string } | null)?.back;
  const back = from?.startsWith("/home") ? from : "/map";
  const { profile, progress } = useActive();
  const buy = useGame((s) => s.buyAccessory);
  const equip = useGame((s) => s.equipAccessory);
  // Món đang "thử" trên người thú (chưa cần mua). Đeo/tháo thật thì bỏ thử.
  const [trying, setTrying] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  const base = companionOf(profile, progress);
  const tried = ACCESSORIES.find((a) => a.id === trying) ?? null;
  const shownAsset = tried ? tried.asset : base.accessoryAsset;
  const cheering = tried !== null || profile.equippedAccessory !== null;

  const tryOn = (id: string) => {
    playSfx("tap");
    setTrying((cur) => (cur === id ? null : id));
    setTries((n) => n + 1);
  };

  return (
    <main className="screen shop-screen">
      <TopBar back={back} title={t("shop.title")}>
        <Counter icon="shell" value={profile.shells} label={t("common.shells")} />
      </TopBar>
      <div className="shop-stage">
        {tried && <Burst trigger={`try-${tries}`} count={14} spread={120} />}
        <Companion
          key={shownAsset ?? "none"}
          {...base}
          accessoryAsset={shownAsset}
          size="lg"
          mood={cheering ? "cheer" : "idle"}
          message={tried ? t("shop.tryLooks", { name: tried.name }) : null}
        />
        <span className="shop-spotlight" aria-hidden />
      </div>
      <div className="shop-grid">
        {ACCESSORIES.map((a) => {
          const owned = profile.accessories.includes(a.id);
          const wearing = profile.equippedAccessory === a.id;
          return (
            <div key={a.id} className={`shop-item ${wearing ? "shop-wearing" : ""} ${trying === a.id ? "shop-trying" : ""}`}>
              <button
                type="button"
                className="pedestal"
                aria-label={t("shop.tryOn", { name: a.name })}
                aria-pressed={trying === a.id}
                onClick={() => tryOn(a.id)}
              >
                <span className="pedestal-item">
                  <Asset k={a.asset} size="xl" decorative />
                </span>
                <span className="pedestal-base" aria-hidden />
              </button>
              <span className="shop-name">{a.name}</span>
              {owned ? (
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setTrying(null);
                    void equip(wearing ? null : a.id);
                  }}
                >
                  {wearing ? t("shop.takeOff") : t("shop.wear")}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={profile.shells < a.price}
                  title={profile.shells < a.price ? t("shop.notEnough") : undefined}
                  onClick={() => void buy(a.id)}
                >
                  {t("shop.buy")} · <Asset k="shell" size="sm" decorative /> {a.price}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
