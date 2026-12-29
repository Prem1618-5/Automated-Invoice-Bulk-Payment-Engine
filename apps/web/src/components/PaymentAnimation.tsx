import type { PaymentRunDetail } from "@arad/core";
import { ArrowRight, Check, Landmark, Play, ShieldCheck, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Amount } from "./ui";
import { useT } from "../i18n";
import { haptic } from "../lib/haptics";

type Stage = "validating" | "sending" | "done";

const PARTICLE_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

function demoUtr(ref: string, idx: number) {
  const digits = ref.replace(/\D/g, "").slice(-6).padStart(6, "0");
  return `HDFCR5${digits}${String(idx + 1).padStart(3, "0")}`;
}

export function PaymentAnimation({
  open,
  run,
  demoMode = false,
  onClose,
}: {
  open: boolean;
  run: PaymentRunDetail;
  /** True when replaying visually without changing payment status. */
  demoMode?: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const [cycle, setCycle] = useState(0);
  const [stage, setStage] = useState<Stage>("validating");
  const [sentCount, setSentCount] = useState(0);
  const [displayPaise, setDisplayPaise] = useState(0);

  const items = run.items.slice(0, 6);
  const totalItems = run.items.length || 1;
  const totalPaise = run.totalPaise;

  const progressPct = useMemo(() => {
    if (stage === "validating") return 18;
    if (stage === "sending") return 22 + Math.round((sentCount / totalItems) * 68);
    return 100;
  }, [stage, sentCount, totalItems]);

  useEffect(() => {
    if (!open) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setStage("done");
      setSentCount(run.items.length);
      setDisplayPaise(totalPaise);
      return;
    }

    setStage("validating");
    setSentCount(0);
    setDisplayPaise(0);
    const timers: ReturnType<typeof setTimeout>[] = [];

    timers.push(
      setTimeout(() => {
        setStage("sending");
        haptic(8);
      }, 950),
    );

    const stepMs = Math.max(220, Math.min(440, Math.floor(1350 / totalItems)));
    run.items.forEach((_, i) => {
      timers.push(
        setTimeout(
          () => {
            const done = i + 1;
            setSentCount(done);
            const partial = run.items.slice(0, done).reduce((s, x) => s + x.amountPaise, 0);
            setDisplayPaise(partial);
          },
          1050 + i * stepMs,
        ),
      );
    });

    const settleAt = 1050 + totalItems * stepMs + 320;
    timers.push(
      setTimeout(() => {
        setStage("done");
        setDisplayPaise(totalPaise);
        haptic([12, 50, 18]);
      }, settleAt),
    );

    return () => timers.forEach(clearTimeout);
  }, [open, cycle, run.items, totalItems, totalPaise]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const extra = Math.max(0, run.items.length - items.length);

  return (
    <div className="pt-safe pb-safe fixed inset-0 z-50 flex flex-col bg-bg/98 backdrop-blur" role="dialog" aria-modal="true" aria-labelledby="pay-anim-title">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between px-4 pt-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-cap font-semibold text-brand">
          <Sparkles size={14} strokeWidth={2} />
          {demoMode ? t("payAnim.demoBadge") : t("payAnim.liveBadge")}
        </span>
        <button type="button" className="icon-btn text-muted" aria-label={t("common.close")} onClick={onClose}>
          <X size={20} strokeWidth={1.75} />
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-5 py-4 text-center">
        {/* Top icon / celebratory seal */}
        <div className="relative mb-5 flex h-28 w-28 items-center justify-center">
          {stage === "validating" && (
            <>
              <span className="pay-pulse absolute inset-2 rounded-full bg-info-soft" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-info/25 bg-surface text-info shadow-[var(--shadow-card)]">
                <ShieldCheck size={38} strokeWidth={1.85} />
              </div>
            </>
          )}
          {stage === "sending" && (
            <>
              <span className="pay-pulse absolute inset-1 rounded-full bg-brand-soft" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-brand text-brand-ink shadow-[var(--shadow-card)]">
                <Landmark size={36} strokeWidth={1.85} />
              </div>
            </>
          )}
          {stage === "done" && (
            <>
              <span className="absolute inset-0 rounded-full bg-ok-soft" style={{ animation: "ring-out 950ms 120ms ease-out both" }} />
              {PARTICLE_ANGLES.map((deg, idx) => (
                <span
                  key={deg}
                  className="pay-spark"
                  style={{
                    ["--ang" as string]: `${deg}deg`,
                    ["--dist" as string]: idx % 2 === 0 ? "68px" : "56px",
                    background: idx % 3 === 0 ? "var(--brand)" : idx % 3 === 1 ? "var(--ok)" : "var(--warn)",
                  }}
                />
              ))}
              <svg viewBox="0 0 120 120" className="anim-pop relative h-28 w-28" aria-hidden>
                <circle cx="60" cy="60" r="54" fill="var(--ok)" />
                <path
                  d="M35 61l17 17 34-36"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="84"
                  style={{ ["--len" as string]: "84", animation: "draw 420ms 160ms var(--ease-out-soft) both" }}
                />
              </svg>
            </>
          )}
        </div>

        <h2 id="pay-anim-title" className="text-h1 font-semibold">
          {stage === "validating" ? t("payAnim.stage1Title") : stage === "sending" ? t("payAnim.stage2Title") : t("payAnim.stage3Title")}
        </h2>
        <p className="mt-1 text-body text-muted">
          {stage === "validating"
            ? t("payAnim.stage1Sub", { n: run.count })
            : stage === "sending"
              ? t("payAnim.stage2Sub", { done: sentCount, total: run.items.length })
              : t("payAnim.stage3Sub", { n: run.count, ref: run.ref })}
        </p>

        {/* Big tabular counter */}
        <div className="mt-4 text-amount font-semibold tracking-tight">
          <Amount paise={stage === "validating" ? totalPaise : displayPaise} />
        </div>

        {/* Animated progress rail */}
        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-2">
          <div
            className="pay-bar h-full rounded-full transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Vendor payout rows */}
        <div className="card mt-5 w-full divide-y divide-line overflow-hidden text-left shadow-[var(--shadow-card)]">
          {items.map((it, idx) => {
            const settled = stage === "done" || (stage === "sending" && idx < sentCount);
            const sendingNow = stage === "sending" && idx === sentCount;
            const utr = it.utr ?? demoUtr(run.ref, idx);
            return (
              <div key={it.id} className={`flex items-center gap-3 px-4 py-2.5 transition-colors duration-300 ${settled ? "bg-ok-soft/45" : sendingNow ? "bg-brand-soft/45" : ""}`}>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-cap font-semibold transition-all duration-300 ${
                    settled ? "bg-ok text-white scale-100" : sendingNow ? "bg-brand text-brand-ink animate-pulse" : "bg-surface-2 text-muted"
                  }`}
                >
                  {settled ? <Check size={16} strokeWidth={3} /> : <ArrowRight size={15} strokeWidth={2} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body font-semibold">{it.vendorName}</p>
                  <p className="num truncate text-[12px] leading-4 text-muted">
                    {it.txnType === "R" ? "RTGS" : it.txnType === "I" ? "HDFC" : "NEFT"} · {settled ? `UTR ${utr}` : it.accountMasked}
                  </p>
                </div>
                <Amount paise={it.amountPaise} strong className="text-body" />
              </div>
            );
          })}
          {extra > 0 && (
            <div className="bg-surface-2/60 px-4 py-2 text-center text-cap font-semibold text-muted">
              {t("payAnim.moreVendors", { n: extra })}
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-lg gap-2 px-4 pb-5">
        {stage === "done" && (
          <button
            type="button"
            className="btn btn-secondary flex-1"
            onClick={() => setCycle((c) => c + 1)}
          >
            <Play size={18} strokeWidth={2} /> {t("payAnim.replay")}
          </button>
        )}
        <button type="button" className="btn btn-primary flex-1" onClick={onClose}>
          {stage === "done" ? t("payAnim.done") : t("common.close")}
        </button>
      </div>
    </div>
  );
}
