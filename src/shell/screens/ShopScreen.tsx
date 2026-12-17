import { useTranslation } from "react-i18next";
import { ACCESSORIES } from "../../core/shop";
import { useGame } from "../../state/GameProvider";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { Counter, TopBar } from "../components/TopBar";
import { companionOf, useActive } from "../hooks";

export function ShopScreen() {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const buy = useGame((s) => s.buyAccessory);
  const equip = useGame((s) => s.equipAccessory);

  return (
    <main className="screen shop-screen">
      <TopBar back="/map" title={t("shop.title")}>
        <Counter icon="shell" value={profile.shells} label={t("common.shells")} />
      </TopBar>
      <div className="screen-center">
        <Companion key={profile.equippedAccessory ?? "none"} {...companionOf(profile, progress)} size="lg" mood={profile.equippedAccessory ? "cheer" : "idle"} />
      </div>
      <div className="shop-grid">
        {ACCESSORIES.map((a) => {
          const owned = profile.accessories.includes(a.id);
          const wearing = profile.equippedAccessory === a.id;
          return (
            <div key={a.id} className={`shop-item ${wearing ? "shop-wearing" : ""}`}>
              <Asset k={a.asset} size="xl" />
              <span className="shop-name">{a.name}</span>
              {owned ? (
                <button type="button" className="btn" onClick={() => void equip(wearing ? null : a.id)}>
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
