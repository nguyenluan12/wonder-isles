import { useTranslation } from "react-i18next";
import { houseLevel, levelDef } from "../../../core/home";
import { ownsVehicle, VEHICLES, vehicleStatus } from "../../../core/vehicles";
import { playSfx } from "../../../platform/sfx";
import { useGame } from "../../../state/GameProvider";
import { useActive } from "../../hooks";
import { Asset } from "../Asset";

/** Ga-ra: mua và chọn xe; xe đang chọn chở thú tới các đảo trên bản đồ. */
export function GarageCard() {
  const { t } = useTranslation();
  const { profile, progress } = useActive();
  const buy = useGame((s) => s.buyVehicle);
  const select = useGame((s) => s.selectVehicle);
  const have = { level: houseLevel(profile.ledger), regions: Object.keys(progress.regions).length, shells: profile.shells };
  const current = profile.home.vehicle ?? null;

  return (
    <section className="garage-card" aria-label={t("home.garageTitle")}>
      <h2>
        <Asset k="ui-garage" size="sm" decorative /> {t("home.garageTitle")}
      </h2>
      <p className="garage-tip">{t("home.garageTip")}</p>
      {/* Cuộn ngang: tabIndex để bàn phím cũng cuộn được khi chưa có nút nào trong danh sách. */}
      <ul className="garage-list" tabIndex={0} aria-label={t("home.garageTitle")}>
        {VEHICLES.map((v) => {
          const owned = ownsVehicle(profile.ledger, v.id);
          const st = vehicleStatus(v, have);
          const inUse = current === v.id;
          return (
            <li key={v.id} className={`garage-item ${inUse ? "is-current" : ""} ${!owned && !st.unlocked ? "is-locked" : ""}`}>
              <Asset k={v.asset} size="lg" decorative />
              <span className="garage-name">{v.name}</span>
              {owned ? (
                <button
                  type="button"
                  className={`btn ${inUse ? "btn-primary" : ""}`}
                  aria-pressed={inUse}
                  aria-label={`${inUse ? t("home.vehicleInUse") : t("home.vehicleUse")}: ${v.name}`}
                  onClick={() => {
                    playSfx("tap");
                    void select(inUse ? null : v.id);
                  }}
                >
                  {inUse ? t("home.vehicleInUse") : t("home.vehicleUse")}
                </button>
              ) : st.unlocked ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!st.affordable}
                  aria-label={`${t("home.vehicleBuy", { price: v.price })} ${v.name}`}
                  onClick={async () => {
                    if (!(await buy(v.id))) playSfx("coin");
                  }}
                >
                  {t("home.vehicleBuy", { price: v.price })}
                </button>
              ) : (
                <span className="garage-need">
                  <Asset k="ui-lock" size="sm" decorative />{" "}
                  {v.level && have.level < v.level
                    ? t("home.vehicleNeedLevel", { house: levelDef(v.level).name })
                    : t("home.vehicleNeedRegions", { count: v.regions ?? 0 })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
