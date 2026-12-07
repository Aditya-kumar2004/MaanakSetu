import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FieldError } from "@/components/common/FieldError";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const CAPTCHA_VALIDITY_SECONDS = 60;
const CAPTCHA_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const INITIAL_SSR_CODE = "7KQ2M";

function generateCaptchaCode(length = 5) {
  let code = "";
  for (let i = 0; i < length; i += 1) {
    code += CAPTCHA_ALPHABET[Math.floor(Math.random() * CAPTCHA_ALPHABET.length)];
  }
  return code;
}

function buildCaptchaSnapshot(code, ttlSeconds = CAPTCHA_VALIDITY_SECONDS) {
  const issuedAt = Date.now();
  return {
    code,
    issuedAt,
    expiresAt: issuedAt + ttlSeconds * 1000,
  };
}

function validateCaptchaEntry(
  input,
  snapshot,
  now = Date.now(),
  ttlSeconds = CAPTCHA_VALIDITY_SECONDS,
) {
  const cleaned = String(input || "").trim();
  if (!cleaned) {
    return { valid: false, message: "Enter the characters shown" };
  }
  if (!snapshot || now >= snapshot.expiresAt) {
    return {
      valid: false,
      message: `Captcha expired (valid for ${ttlSeconds} seconds only). Click refresh for a new code.`,
    };
  }
  if (cleaned.toUpperCase() !== snapshot.code) {
    return { valid: false, message: "Captcha does not match. Try again." };
  }
  return { valid: true, message: "" };
}

export function CaptchaField({
  id = "captcha",
  label = "Security Verification",
  placeholder = "Enter captcha",
  newCaptchaLabel = "New captcha",
  validForPrefix = "Valid for",
  expiredLabel = "Expired — refresh",
  ttlSeconds = CAPTCHA_VALIDITY_SECONDS,
  validatorRef,
  error,
  inputProps = {},
  onRefresh,
}) {
  // Deterministic initial placeholder for SSR hydration; replaced with a fresh random code on mount.
  const [snapshot, setSnapshot] = useState(() =>
    buildCaptchaSnapshot(INITIAL_SSR_CODE, ttlSeconds),
  );
  const [secondsLeft, setSecondsLeft] = useState(ttlSeconds);
  const snapshotRef = useRef(snapshot);

  const refresh = useCallback(() => {
    const next = buildCaptchaSnapshot(generateCaptchaCode(), ttlSeconds);
    snapshotRef.current = next;
    setSnapshot(next);
    setSecondsLeft(ttlSeconds);
    return next;
  }, [ttlSeconds]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!validatorRef) return;
    validatorRef.current = (value) =>
      validateCaptchaEntry(value, snapshotRef.current, Date.now(), ttlSeconds);
  }, [validatorRef, ttlSeconds, snapshot]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((snapshotRef.current.expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [snapshot.expiresAt]);

  const isExpired = secondsLeft <= 0;

  function handleRefresh() {
    refresh();
    onRefresh?.();
  }

  return (
    <div className="space-y-0.5 2xl:space-y-1">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="text-[11px] font-semibold text-slate-800 2xl:text-xs">
          {label} <span className="text-destructive">*</span>
        </Label>
        <span
          role="status"
          aria-live="polite"
          className={`text-[10px] font-semibold tabular-nums 2xl:text-[11px] ${
            isExpired
              ? "text-destructive"
              : secondsLeft <= 15
                ? "text-amber-600"
                : "text-emerald-700"
          }`}
        >
          {isExpired ? expiredLabel : `${validForPrefix} ${secondsLeft}s`}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div
          aria-label={`Captcha: ${snapshot.code.split("").join(" ")}`}
          className={`grid h-8 w-24 shrink-0 select-none place-items-center rounded-lg border font-mono text-xs font-bold italic tracking-[0.2em] line-through decoration-[#F58220]/70 transition-opacity 2xl:h-9 2xl:text-sm ${
            isExpired
              ? "border-red-200 bg-red-50/70 text-slate-400 opacity-65"
              : "border-slate-200 bg-[#EEF5FF] text-[#082B70]"
          }`}
        >
          {snapshot.code}
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-8 w-8 shrink-0 rounded-lg border-slate-200 bg-white 2xl:h-9 2xl:w-9"
          aria-label={newCaptchaLabel}
          onClick={handleRefresh}
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#082B70]" />
        </Button>
        <Input
          id={id}
          className="h-8 rounded-lg border-slate-200 bg-white text-xs sm:text-sm 2xl:h-9"
          placeholder={placeholder}
          aria-invalid={!!error || isExpired}
          {...inputProps}
        />
      </div>

      <FieldError message={error} />
    </div>
  );
}
