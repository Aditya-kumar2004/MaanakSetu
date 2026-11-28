import { AlertTriangle, CheckCircle2, Loader2, QrCode, ShieldX } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSite } from "@/i18n/useSite";
import { verifyCertificate } from "@/services/certificates";

const styles = {
  valid: { cls: "border-success bg-success/10 text-success", Icon: CheckCircle2 },
  expired: { cls: "border-warning bg-warning/15 text-warning-foreground", Icon: AlertTriangle },
  revoked: { cls: "border-destructive bg-destructive/10 text-destructive", Icon: ShieldX },
};

const demoIds = [
  { id: "MS-2026-000123", tag: "valid" },
  { id: "MS-2024-004512", tag: "expired" },
  { id: "MS-2025-009001", tag: "revoked" },
];

export function VerifyStrip() {
  const { t } = useSite();
  const [id, setId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(undefined);
  const [error, setError] = useState("");

  const runVerify = useCallback(
    async (targetId) => {
      if (!targetId.trim()) {
        return setError(t.verify.emptyError);
      }
      setError("");
      setLoading(true);
      setResult(await verifyCertificate(targetId));
      setLoading(false);
    },
    [t.verify.emptyError],
  );

  useEffect(() => {
    function handleSampleVerify(event) {
      const sampleId = typeof event.detail === "string" ? event.detail : "MS-2026-000123";
      setId(sampleId);
      runVerify(sampleId);
    }

    window.addEventListener("maanaksetu:sample-verify", handleSampleVerify);
    return () => window.removeEventListener("maanaksetu:sample-verify", handleSampleVerify);
  }, [runVerify]);

  async function onSubmit(e) {
    e.preventDefault();
    await runVerify(id);
  }

  return (
    <section
      id="verify"
      className="mx-auto w-full scroll-mt-32 px-4 py-8 sm:px-6 sm:py-10 lg:px-10"
    >
      <div className="grid items-center gap-8 rounded-2xl border border-border/80 bg-[linear-gradient(125deg,#fdf7f0_0%,#f7f9fd_48%,#edf2fc_100%)] p-6 shadow-card md:p-9 lg:grid-cols-[1.12fr_1fr]">
        <div>
          <h2 className="text-2xl font-extrabold text-navy sm:text-[1.75rem]">{t.verifyTitle}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">{t.verifySub}</p>
          <form onSubmit={onSubmit} className="mt-5 space-y-2.5" noValidate>
            <label htmlFor="cert-id" className="block text-sm font-semibold text-foreground">
              {t.verify.enterIdLabel}
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Input
                id="cert-id"
                value={id}
                onChange={(e) => setId(e.target.value)}
                placeholder={t.verify.placeholder}
                className="h-11 rounded-lg bg-white shadow-2xs"
                aria-invalid={!!error}
                aria-describedby="cert-help"
              />
              <Button
                type="submit"
                variant="saffron"
                size="lg"
                disabled={loading}
                className="h-11 rounded-lg px-6 font-semibold shadow-2xs"
              >
                {loading && <Loader2 className="animate-spin" />}
                {t.verifyBtn}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="h-11 rounded-lg bg-white shadow-2xs"
                onClick={() => toast.info(t.verify.scanToast)}
              >
                <QrCode />
                {t.scanQr}
              </Button>
            </div>
            {error ? (
              <p id="cert-help" className="text-xs text-destructive">
                {error}
              </p>
            ) : (
              <div
                id="cert-help"
                className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-muted-foreground"
              >
                <span>{t.verify.tryDemo}</span>
                {demoIds.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setId(d.id);
                      runVerify(d.id);
                    }}
                    className="rounded-md border border-border/90 bg-white/90 px-2 py-0.5 text-[11px] font-medium text-foreground shadow-2xs transition hover:border-saffron hover:text-navy"
                  >
                    {d.id} ({t.verify.statusLabels[d.tag]})
                  </button>
                ))}
              </div>
            )}
          </form>
        </div>

        <div aria-live="polite" className="flex items-center">
          {result === undefined && !loading && (
            <div className="relative flex min-h-[175px] w-full items-center justify-between gap-4 overflow-hidden rounded-xl border border-border/70 bg-white/90 px-6 py-8 shadow-sm backdrop-blur-sm sm:px-8">
              <div className="relative z-10 mx-auto text-center lg:mx-0 lg:flex-1">
                <p className="text-base font-bold text-navy">{t.verify.resultPreviewTitle}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t.verify.resultPreviewSub}</p>
              </div>
              <svg
                viewBox="0 0 110 120"
                className="hidden h-28 w-24 shrink-0 select-none sm:block"
                aria-hidden
              >
                <rect
                  x="10"
                  y="8"
                  width="74"
                  height="96"
                  rx="8"
                  fill="#eef3fb"
                  stroke="#d3dff2"
                  strokeWidth="2"
                />
                <circle cx="47" cy="34" r="11" fill="#dbe6f7" />
                <path
                  d="M42 34l3.5 3.5 6.5-7"
                  fill="none"
                  stroke="#94add6"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect x="24" y="54" width="46" height="5" rx="2.5" fill="#d8e3f4" />
                <rect x="24" y="65" width="38" height="4" rx="2" fill="#e1e9f7" />
                <path
                  d="M24 85c5-4 8 2 13-1s7-3 12 0"
                  fill="none"
                  stroke="#b8cae6"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M78 58l18 7v14c0 12-7.5 22-18 26-10.5-4-18-14-18-26V65l18-7z"
                  fill="#c7d5ec"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <path
                  d="M71 80l5 5 9-10"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
          {loading && (
            <div className="w-full rounded-xl border border-border/70 bg-white/90 p-8 text-center text-sm text-muted-foreground shadow-sm">
              <Loader2 className="mx-auto mb-2 animate-spin text-navy" />
              {t.verify.checking}
            </div>
          )}
          {!loading && result === null && (
            <div className="w-full rounded-xl border-2 border-destructive bg-destructive/10 p-6 text-destructive">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldX /> {t.verify.notFoundTitle}
              </div>
              <p className="mt-2 text-sm">{t.verify.notFoundDesc}</p>
              <p className="mt-3 text-xs opacity-80">{t.verify.demoTag}</p>
            </div>
          )}
          {!loading &&
            result &&
            (() => {
              const s = styles[result.status];
              return (
                <div className={`w-full rounded-xl border-2 bg-white p-6 shadow-sm ${s.cls}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-lg font-semibold">
                      <s.Icon /> {t.verify.statusLabels[result.status]}
                    </div>
                    <span className="rounded bg-surface px-2 py-0.5 text-xs text-muted-foreground">
                      {t.verify.demoTag}
                    </span>
                  </div>
                  <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-sm text-foreground sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">{t.verify.fields.certId}</dt>
                      <dd className="font-medium">{result.id}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t.verify.fields.instrument}</dt>
                      <dd className="font-medium">{result.instrument}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t.verify.fields.validFrom}</dt>
                      <dd className="font-medium">{result.validFrom}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">{t.verify.fields.validTo}</dt>
                      <dd className="font-medium">{result.validTo}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-muted-foreground">{t.verify.fields.office}</dt>
                      <dd className="font-medium">{result.office}</dd>
                    </div>
                  </dl>
                </div>
              );
            })()}
        </div>
      </div>
    </section>
  );
}
