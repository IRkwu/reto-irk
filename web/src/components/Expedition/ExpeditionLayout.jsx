import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useI18n } from "../../i18n";
import Brand from "./Brand.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import SettingsDialog from "./SettingsDialog.jsx";

const SECTIONS = [
  { to: "/", key: "challenges" },
  { to: "/players", key: "players" },
  { to: "/dinos", key: "dinos" },
  { to: "/maps", key: "maps" },
];

export default function ExpeditionLayout({ fullHeight = false, mainClass = "wrap", children }) {
  const { logout } = useAuth();
  const { t } = useI18n();
  const { pathname } = useLocation();

  return (
    <div data-expedition className={fullHeight ? "fullHeight" : undefined}>
      <header>
        <div className="wrap bar">
          <Link className="brand" to="/" aria-label="Reto IRK">
            <Brand />
          </Link>
          <nav aria-label={t("nav.main")}>
            {SECTIONS.map(({ to, key }) => {
              const insideChallenge = key === "challenges" && pathname.startsWith("/challenges/");
              const SectionLink = insideChallenge ? Link : NavLink;

              return (
                <SectionLink key={key} to={to} aria-current={insideChallenge ? "page" : undefined}>
                  <ExpeditionIcon name={key} />
                  {t(`nav.${key}`)}
                </SectionLink>
              );
            })}
          </nav>
          <div className="tools">
            <SettingsDialog />
            <button
              type="button"
              className="square"
              title={t("nav.logout")}
              aria-label={t("nav.logout")}
              onClick={logout}
            >
              <ExpeditionIcon name="logout" />
            </button>
          </div>
        </div>
      </header>
      <main className={mainClass}>{children}</main>
    </div>
  );
}
