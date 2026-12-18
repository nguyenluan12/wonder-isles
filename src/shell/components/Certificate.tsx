import { useTranslation } from "react-i18next";
import { findRegion } from "../../content/registry";
import { isRegionConquered } from "../../core/progression";
import { assetDef, guardianKey } from "../../assets/theme";
import type { Profile, ProfileProgress } from "../../platform/storage/model";
import { companionOf } from "../hooks";
import { Asset } from "./Asset";
import { Companion, SPECIES_NAMES } from "./Companion";
import { GuardianFace } from "./GuardianFace";

/** Vùng đã chinh phục có thể in giấy khen. */
export function canCertify(progress: ProfileProgress, regionId: string): boolean {
  const found = findRegion(regionId);
  return !!found && isRegionConquered(found.region, progress.nodes);
}

/**
 * Giấy khen khi bé chinh phục một vùng: tên bé, Hộ Vệ đã vượt qua, số sao, thú đồng hành, ngày.
 * In được (CSS `@media print` chỉ in tờ giấy khen khi nó đang mở).
 */
export function Certificate({ profile, progress, regionId, date = new Date() }: { profile: Profile; progress: ProfileProgress; regionId: string; date?: Date }) {
  const { t } = useTranslation();
  const found = findRegion(regionId);
  if (!found) return null;
  const { subject, region } = found;
  const stars = region.nodes.reduce((sum, n) => sum + (progress.nodes[n.id]?.stars ?? 0), 0);
  const me = companionOf(profile, progress);
  return (
    <article className="cert-sheet print-sheet" aria-label={t("cert.title")} style={{ ["--island" as string]: subject.island.color }}>
      <div className="cert-frame">
        <p className="cert-org">{t("cert.org")}</p>
        <h2 className="cert-title">{t("cert.title")}</h2>
        <p className="cert-to">{t("cert.to")}</p>
        <p className="cert-name">{profile.name}</p>
        <p className="cert-for">
          {t("cert.for", { guardian: assetDef(guardianKey(region.id)).label, region: region.name, island: subject.island.name })}
        </p>
        <p className="cert-stars" aria-label={t("cert.stars", { count: stars, total: region.nodes.length * 3 })}>
          <Asset k="star" size="md" decorative /> {stars}/{region.nodes.length * 3}
        </p>
        <div className="cert-cast" aria-hidden>
          <GuardianFace regionId={region.id} size="xl" mood="happy" decorative />
          <span className="cert-medal">
            <Asset k="ui-trophy" size="xl" decorative />
          </span>
          <Companion {...me} size="md" mood="dance" />
        </div>
        <div className="cert-foot">
          <span>{t("cert.date", { date: date.toLocaleDateString("vi-VN") })}</span>
          <span>{t("cert.sign", { name: SPECIES_NAMES[me.species] })}</span>
        </div>
      </div>
    </article>
  );
}
