import { Link } from "@tanstack/react-router";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Pause,
  Play,
  QrCode,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useSite } from "@/i18n/useSite";

function getHeroSlides(t) {
  const slideMeta = [
    {
      id: "portal",
      video: "/videos/clip3.mp4",
      poster: "/videos/clip3-poster.webp",
      icons: [FileCheck2, QrCode, Radio],
      bgClass: "from-[#171c68] via-[#283396] to-[#3942a8]",
    },
    {
      id: "gatc",
      video: "/videos/clip2.mp4",
      poster: "/videos/clip2-poster.webp",
      icons: [ShieldCheck, FileCheck2, CheckCircle2],
      bgClass: "from-[#0b3358] via-[#104966] to-[#0f645d]",
    },
    {
      id: "citizen",
      video: "/videos/clip1.mp4",
      poster: "/videos/clip1-poster.webp",
      icons: [QrCode, ShieldCheck, Radio],
      bgClass: "from-[#7a3109] via-[#a3450d] to-[#c45c14]",
    },
  ];

  return slideMeta.map((meta, idx) => {
    const copy = t.hero.slides[idx];
    return {
      ...meta,
      ...copy,
      ctaPrimary: { label: t.apply, to: "/register" },
      ctaSecondary: { label: t.verifyCert, href: "#verify" },
    };
  });
}

// Keep index inside the middle set [3, 4, 5] so left/right wrapping is seamless
function wrapToMiddleCopy(index, total) {
  return total + (((index % total) + total) % total);
}

// Blurred side card shown on the left and right edges on larger screens
function HeroSideCard({ slide, showPosterEagerly, onSelect }) {
  return (
    <div
      className={`relative isolate flex min-h-[380px] w-full scale-[0.985] flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${slide.bgClass} px-6 py-6 text-white opacity-85 transition-[transform,opacity] duration-700 ease-out hover:opacity-95 md:h-[calc(100dvh-9.5rem)] md:min-h-[380px] md:max-h-[620px] sm:px-10 sm:py-7 lg:px-12 lg:py-8`}
    >
      <img
        src={slide.poster}
        alt=""
        aria-hidden
        loading={showPosterEagerly ? "eager" : "lazy"}
        decoding="async"
        className="pointer-events-none absolute inset-0 h-full w-full scale-[1.06] object-cover object-[50%_22%] opacity-25 mix-blend-luminosity"
      />
      <button
        type="button"
        onClick={onSelect}
        aria-label={`Show slide: ${slide.title}`}
        className="absolute inset-0 z-10 cursor-pointer"
      />
      <div className="pointer-events-none relative z-10 select-none blur-[1.2px] opacity-85">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
          {slide.accentLabel}
        </p>
        <p className="mt-2 line-clamp-3 text-lg font-bold leading-snug">{slide.title}</p>
        <p className="mt-2 line-clamp-3 text-xs text-white/80">{slide.subtitle}</p>
      </div>
    </div>
  );
}

// Center active slide with background video, Ministry lockup, copy, and controls
function HeroActiveCard({
  slide,
  slides,
  activeIdx,
  videoFailed,
  videoRef,
  resumeTimeRef,
  paused,
  pauseLabel,
  playLabel,
  onTogglePause,
  onSelectDot,
  onVideoError,
}) {
  return (
    <div
      className={`relative isolate flex min-h-[380px] w-full scale-100 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${slide.bgClass} px-6 py-6 text-white opacity-100 shadow-card transition-[transform,opacity] duration-700 ease-out md:h-[calc(100dvh-9.5rem)] md:min-h-[380px] md:max-h-[620px] sm:px-10 sm:py-7 lg:px-12 lg:py-8`}
    >
      {videoFailed ? (
        <img
          src={slide.poster}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full scale-[1.06] object-cover object-[50%_22%] opacity-35"
        />
      ) : (
        <video
          key={slide.id}
          ref={videoRef}
          src={slide.video}
          poster={slide.poster}
          muted
          autoPlay
          loop
          playsInline
          preload="auto"
          aria-hidden
          onLoadedMetadata={(ev) => {
            if (resumeTimeRef.current !== null) {
              try {
                ev.currentTarget.currentTime = resumeTimeRef.current;
              } catch {
                // Ignore browser seek limits
              }
              resumeTimeRef.current = null;
            }
          }}
          onError={onVideoError}
          className="pointer-events-none absolute inset-0 h-full w-full scale-[1.06] object-cover object-[50%_22%] brightness-[1.09] contrast-[1.06] saturate-[1.08]"
        />
      )}

      {/* Dark readability overlay behind left headline and bottom bar */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(6,10,22,0.78)_0%,rgba(6,10,22,0.44)_30%,rgba(6,10,22,0.08)_50%,transparent_64%),linear-gradient(0deg,rgba(6,10,22,0.52)_0%,transparent_18%)]"
        aria-hidden
      />

      {/* Top badge and Ministry lockup */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-3 py-1 text-xs font-medium tracking-wide backdrop-blur-sm">
          <span className="tricolor-bar h-2 w-4 rounded-sm" aria-hidden />
          {slide.kicker}
        </p>
        <div className="hidden rounded-full bg-white px-4 py-1.5 shadow-sm sm:block">
          <img
            src="/images/ministry-maanaksetu-lockup.png"
            alt="Ministry of Consumer Affairs & MaanakSetu"
            className="h-8 w-auto sm:h-9"
            width={600}
            height={160}
            decoding="async"
          />
        </div>
      </div>

      {/* Main title, description, and CTA buttons */}
      <div className="relative z-10 my-2 max-w-xl">
        <h1 className="line-clamp-2 text-2xl font-extrabold leading-tight drop-shadow-sm sm:text-3xl lg:text-[2.6rem] lg:leading-[1.12]">
          {slide.title}
        </h1>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-white/95 drop-shadow-sm sm:text-base">
          {slide.subtitle}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button asChild size="lg" variant="heroSolid">
            <Link to={slide.ctaPrimary.to}>{slide.ctaPrimary.label}</Link>
          </Button>
          <Button asChild size="lg" variant="heroOutline">
            <a href={slide.ctaSecondary.href}>{slide.ctaSecondary.label}</a>
          </Button>
        </div>
      </div>

      {/* Bottom feature bullets and slide dots */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/20 pt-3">
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs drop-shadow-sm sm:text-sm">
          {slide.bullets.map((bullet, i) => {
            const BulletIcon = slide.icons[i] ?? CheckCircle2;
            return (
              <li key={bullet} className="flex items-center gap-1.5 text-white">
                <BulletIcon className="h-4 w-4 text-saffron" aria-hidden />
                {bullet}
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2 rounded-full bg-black/30 px-2.5 py-1 backdrop-blur-sm">
          {slides.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={`Show slide ${i + 1}`}
              aria-current={i === activeIdx}
              onClick={() => onSelectDot(i)}
              className={`h-2 rounded-full transition-all ${
                i === activeIdx ? "w-7 bg-saffron" : "w-2 bg-white/55 hover:bg-white/80"
              }`}
            />
          ))}
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? playLabel : pauseLabel}
            className="ml-1 rounded-full border border-white/40 bg-white/10 p-1.5 text-white transition hover:bg-white/25"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  const { t } = useSite();
  const slides = getHeroSlides(t);
  const total = slides.length;

  // Render 3 copies so sliding continuously from right to left never hits a blank edge
  const trackSlides = [...slides, ...slides, ...slides];

  const [pos, setPos] = useState(total);
  const [instant, setInstant] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState({});
  const activeVideoRef = useRef(null);
  const resumeTimeRef = useRef(null);

  const activeIdx = ((pos % total) + total) % total;

  // Slide next card from right to left into center
  const slideNext = useCallback(() => {
    setInstant(false);
    setPos((current) => {
      const safe = current >= total * 2 + 1 ? current - total : current;
      return safe + 1;
    });
  }, [total]);

  // Slide previous card from left to right into center
  const slidePrev = useCallback(() => {
    setInstant(false);
    setPos((current) => {
      const safe = current <= 1 ? current + total : current;
      return safe - 1;
    });
  }, [total]);

  // Jump forward right-to-left when user clicks an indicator dot
  function goToSlide(targetIdx) {
    const stepsForward = (targetIdx - activeIdx + total) % total;
    if (stepsForward === 0) return;

    setInstant(false);
    setPos((current) => {
      let base = current;
      if (base < total) base += total;
      if (base > total * 2) base -= total;
      return base + stepsForward;
    });
  }

  // Re-enable smooth animation one frame after snapping back to the middle copy
  useEffect(() => {
    if (!instant) return;
    const frameId = requestAnimationFrame(() => setInstant(false));
    return () => cancelAnimationFrame(frameId);
  }, [instant]);

  // After sliding past the middle copy, snap quietly back while keeping video playback position
  function handleTrackTransitionEnd(e) {
    if (e.target !== e.currentTarget) return;
    if (pos < total || pos >= total * 2) {
      if (activeVideoRef.current && !activeVideoRef.current.paused) {
        resumeTimeRef.current = activeVideoRef.current.currentTime;
      }
      setInstant(true);
      setPos(wrapToMiddleCopy(pos, total));
    }
  }

  // Auto-advance every 7 seconds from right to left unless paused
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(slideNext, 7000);
    return () => clearInterval(timer);
  }, [paused, slideNext]);

  // Sync play/pause state with the active <video> element
  useEffect(() => {
    const videoEl = activeVideoRef.current;
    if (!videoEl) return;

    try {
      if (paused) {
        if (typeof videoEl.pause === "function") videoEl.pause();
      } else if (typeof videoEl.play === "function") {
        const promise = videoEl.play();
        if (promise && typeof promise.catch === "function") promise.catch(() => {});
      }
    } catch {
      // Ignore media errors in headless/test environments
    }
  }, [pos, paused]);

  const trackTransition = instant
    ? "transition-none"
    : "transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]";

  return (
    <section className="relative overflow-hidden bg-surface py-3 sm:py-4" aria-label="Introduction">
      <div className="relative w-full overflow-hidden">
        <div
          onTransitionEnd={handleTrackTransitionEnd}
          style={{
            transform: `translate3d(calc(var(--hero-center) - ${pos} * var(--hero-step)), 0, 0)`,
          }}
          className={`flex w-full will-change-transform [--hero-center:0%] [--hero-step:100%] md:[--hero-center:12%] md:[--hero-step:76%] ${trackTransition}`}
        >
          {trackSlides.map((slide, slot) => {
            const isCenter = slot === pos;
            const slideIdx = slot % total;
            return (
              <div
                key={`${slide.id}-${slot}`}
                className="w-full shrink-0 px-3 md:w-[76%] md:px-2"
                aria-hidden={!isCenter}
              >
                {isCenter ? (
                  <HeroActiveCard
                    slide={slide}
                    slides={slides}
                    activeIdx={activeIdx}
                    videoFailed={!!failed[slideIdx]}
                    videoRef={activeVideoRef}
                    resumeTimeRef={resumeTimeRef}
                    paused={paused}
                    pauseLabel={t.hero.pauseLabel}
                    playLabel={t.hero.playLabel}
                    onTogglePause={() => setPaused((p) => !p)}
                    onSelectDot={goToSlide}
                    onVideoError={() => setFailed((prev) => ({ ...prev, [slideIdx]: true }))}
                  />
                ) : (
                  <HeroSideCard
                    slide={slide}
                    showPosterEagerly={Math.abs(slot - pos) <= 1}
                    onSelect={slot < pos ? slidePrev : slideNext}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Left & Right arrow controls */}
        <button
          type="button"
          onClick={slidePrev}
          aria-label={t.hero.prevLabel}
          className="absolute left-5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-saffron text-saffron-foreground shadow-md transition hover:scale-105 hover:bg-saffron/90 sm:left-7"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={slideNext}
          aria-label={t.hero.nextLabel}
          className="absolute right-5 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-saffron text-saffron-foreground shadow-md transition hover:scale-105 hover:bg-saffron/90 sm:right-7"
        >
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>
    </section>
  );
}
