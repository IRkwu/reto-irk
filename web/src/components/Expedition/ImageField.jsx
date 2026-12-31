import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import Avatar from "./Avatar.jsx";
import Button from "./Button.jsx";
import ExpeditionIcon from "./ExpeditionIcon.jsx";
import Skeleton, { Bone } from "./Skeleton.jsx";

const PREVIEW_CLASSES = { players: "jugadores", dinos: "dinos", maps: "mapas" };
const LOCAL_PATH = /^\/(assets|static)\//;

function isAcceptedUrl(value) {
  if (LOCAL_PATH.test(value)) {
    return true;
  }
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export default function ImageField({ kind, value, onChange, player }) {
  const { t } = useI18n();
  const inputRef = useRef(null);
  const [requested, setRequested] = useState(value.trim());
  const [result, setResult] = useState("idle");
  const [attempts, setAttempts] = useState(0);
  const url = value.trim();
  const isInvalid = Boolean(url) && !isAcceptedUrl(url);
  const shouldLoad = Boolean(url) && !isInvalid && (LOCAL_PATH.test(url) || requested === url);

  useEffect(() => {
    inputRef.current?.setCustomValidity(isInvalid ? t("imageField.invalid") : "");
  }, [isInvalid, t]);

  function changeUrl(event) {
    setResult("idle");
    onChange(event.target.value);
  }

  function testUrl() {
    if (url && !isInvalid) {
      setResult("loading");
      setRequested(url);
      setAttempts((count) => count + 1);
    }
  }

  function statusKey() {
    if (isInvalid) return "invalid";
    if (!url) return "hint";
    if (!shouldLoad) return "pressTest";
    if (result === "failed") return "failed";
    if (result === "loading") return "loading";
    return result === "loaded" ? "loaded" : "hint";
  }

  return (
    <div className="imageInput">
      <label htmlFor="imageUrl">{t(kind === "players" ? "imageField.playerPhoto" : "imageField.imageUrl")}</label>
      <div className="urlrow">
        <span className={`preview ${PREVIEW_CLASSES[kind]}`}>
          {shouldLoad && result !== "failed" ? (
            <img
              key={`${url}-${attempts}`}
              src={url}
              className={url.startsWith("/assets/dinos_icons/") ? "etched" : undefined}
              alt={t("imageField.preview")}
              referrerPolicy="no-referrer"
              onLoad={() => setResult((current) => (current === "loading" ? "loaded" : current))}
              onError={() => setResult("failed")}
            />
          ) : kind === "players" ? (
            <Avatar player={{ ...player, icon_url: null }} />
          ) : (
            <ExpeditionIcon name={kind} />
          )}
        </span>
        <input
          ref={inputRef}
          id="imageUrl"
          type="text"
          autoComplete="off"
          spellCheck="false"
          value={value}
          aria-describedby="imageStatus"
          onChange={changeUrl}
        />
        <Button variant="outline" onClick={testUrl}>
          {t("imageField.test")}
        </Button>
      </div>
      <small
        id="imageStatus"
        aria-live="polite"
        className={isInvalid || result === "failed" ? "problem" : undefined}
      >
        {statusKey() === "loading" ? (
          <Skeleton>
            <Bone width="96px" />
          </Skeleton>
        ) : (
          t(`imageField.${statusKey()}`)
        )}
      </small>
    </div>
  );
}
