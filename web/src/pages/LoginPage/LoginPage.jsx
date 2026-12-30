import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AssetImage from "../../components/AssetImage/AssetImage.jsx";
import Brand from "../../components/Expedition/Brand.jsx";
import ExpeditionIcon from "../../components/Expedition/ExpeditionIcon.jsx";
import { useAuth } from "../../hooks/useAuth";
import { useReturnTarget } from "../../hooks/useReturnTarget";
import { useI18n } from "../../i18n";
import { focusWithoutKeyboard, isTouchScreen } from "../../utils/focus.js";

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const returnTarget = useReturnTarget();
  const passwordRef = useRef(null);
  const [form, setForm] = useState({ username: "", password: "" });
  const [isPasswordVisible, setPasswordVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const revealLabel = t(isPasswordVisible ? "login.hidePassword" : "login.showPassword");

  function changeField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");

    try {
      await login(form);
      navigate(returnTarget, { replace: true });
    } catch (err) {
      setError(err.status === 401 ? t("login.invalid") : err.message || t("login.error"));
      setBusy(false);
      focusWithoutKeyboard(passwordRef.current);
    }
  }

  return (
    <main data-expedition>
      <section className="gate">
        <AssetImage src="/assets/maps/fjordur.webp" className="gateMap" alt="" fallback={null} />
        <AssetImage
          src="/assets/dinos/giganotosaurus.webp"
          className="gateBeast"
          alt=""
          fallback={null}
        />
        <div className="gateText">
          <div className="brand">
            <Brand />
          </div>
          <form className="loginForm" onSubmit={handleSubmit}>
            <h1>{t("login.title")}</h1>
            <label>
              {t("login.username")}
              <input
                name="username"
                value={form.username}
                required
                readOnly={busy}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                autoFocus={!isTouchScreen()}
                onChange={changeField}
              />
            </label>
            <label htmlFor="password">{t("login.password")}</label>
            <div className="secret">
              <input
                ref={passwordRef}
                id="password"
                name="password"
                type={isPasswordVisible ? "text" : "password"}
                value={form.password}
                required
                readOnly={busy}
                autoComplete="current-password"
                onChange={changeField}
              />
              <button
                type="button"
                className="square"
                aria-pressed={isPasswordVisible}
                aria-label={revealLabel}
                title={revealLabel}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                <ExpeditionIcon name={isPasswordVisible ? "eyeOff" : "eye"} />
              </button>
            </div>
            <p className="loginIssue" role="alert">
              {error}
            </p>
            <button type="submit" className="primary" disabled={busy}>
              {t(busy ? "login.submitting" : "login.submit")}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
