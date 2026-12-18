import { useTranslation } from "react-i18next";
import { Navigate, useNavigate, useParams } from "react-router";
import { Certificate, canCertify } from "../components/Certificate";
import { useActive } from "../hooks";

/** `/certificate/:regionId` — giấy khen của bé đang chơi (chỉ khi vùng đã chinh phục). */
export function CertificateScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { regionId = "" } = useParams();
  const { profile, progress } = useActive();
  if (!canCertify(progress, regionId)) return <Navigate to="/map" replace />;
  return (
    <main className="screen screen-center cert-screen">
      <Certificate profile={profile} progress={progress} regionId={regionId} />
      <div className="cert-actions">
        <button type="button" className="btn" onClick={() => navigate(`/region/${regionId}`)}>
          ◀ {t("common.back")}
        </button>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>
          {t("cert.print")}
        </button>
      </div>
    </main>
  );
}
