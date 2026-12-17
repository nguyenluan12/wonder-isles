import { useState } from "react";
import { useTranslation } from "react-i18next";
import { assetDef } from "../../assets/theme";
import { HOME_ITEMS, HOME_SLOTS } from "../../core/home";
import { useGame } from "../../state/GameProvider";
import { Asset } from "../components/Asset";
import { Companion } from "../components/Companion";
import { Counter, TopBar } from "../components/TopBar";
import { companionOf, useActive } from "../hooks";

export function HomeScreen() {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const buy = useGame((s) => s.buyHomeItem);
  const move = useGame((s) => s.moveHomeItem);
  const [selected, setSelected] = useState<number | null>(null);

  const bySlot = new Map(profile.home.placed.map((p) => [p.slot, HOME_ITEMS.find((i) => i.id === p.item)]));
  const full = profile.home.placed.length >= HOME_SLOTS;

  const tapSlot = (slot: number) => {
    if (selected === null) {
      if (bySlot.get(slot)) setSelected(slot);
      return;
    }
    if (selected !== slot) void move(selected, slot);
    setSelected(null);
  };

  return (
    <main className="screen home-screen">
      <TopBar back="/map" title={t("home.title", { name: profile.name })}>
        <Counter icon="shell" value={profile.shells} label={t("common.shells")} />
      </TopBar>

      <Companion {...companionOf(profile, progress)} message={t("home.tip")} />

      <div className="yard" role="grid">
        {Array.from({ length: HOME_SLOTS }, (_, slot) => {
          const item = bySlot.get(slot);
          return (
            <button
              type="button"
              key={slot}
              className={`yard-slot ${selected === slot ? "yard-selected" : ""}`}
              aria-label={item ? t("home.slotWith", { n: slot + 1, name: item.name }) : t("home.emptySlot", { n: slot + 1 })}
              onClick={() => tapSlot(slot)}
            >
              {item && <Asset k={item.asset} size="xl" />}
            </button>
          );
        })}
      </div>

      <h2>{t("home.shopTitle")}</h2>
      <div className="shop-grid">
        {HOME_ITEMS.map((item) => (
          <div key={item.id} className="shop-item">
            <Asset k={item.asset} size="xl" />
            <span className="shop-name">{item.name}</span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={full || profile.shells < item.price}
              title={full ? t("home.full") : undefined}
              aria-label={`${t("home.buy", { price: item.price })} ${assetDef(item.asset).label}`}
              onClick={() => void buy(item.id)}
            >
              {t("home.buy", { price: item.price })}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
