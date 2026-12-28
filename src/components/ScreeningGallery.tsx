import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLocale } from "../data/locale";

interface ScreeningGalleryProps {
  title: string;
  images: string[];
}

export default function ScreeningGallery({ title, images }: ScreeningGalleryProps) {
  const { t } = useLocale();
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const stageBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const count = images.length;

  useEffect(() => {
    setIndex(0);
    setLightboxOpen(false);
  }, [images]);

  // Lightbox keyboard handling (Esc closes, arrows navigate while lightbox is open)
  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLightboxOpen(false);
        stageBtnRef.current?.focus();
      } else if (count > 1 && e.key === "ArrowLeft") {
        setIndex((i) => (i - 1 + count) % count);
      } else if (count > 1 && e.key === "ArrowRight") {
        setIndex((i) => (i + 1) % count);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxOpen, count]);

  function handleGalleryKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (count <= 1 || lightboxOpen) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setIndex((i) => (i - 1 + count) % count);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setIndex((i) => (i + 1) % count);
    }
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (count <= 1) return;
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (count <= 1 || touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 44) {
      if (dx < 0) setIndex((i) => (i + 1) % count);
      else setIndex((i) => (i - 1 + count) % count);
    }
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const currentAlt = t(
    `${title} frame ${index + 1} of ${count}`,
    `${title} 截图，第 ${index + 1} 张，共 ${count} 张`,
  );

  return (
    <>
      <figure
        className="screening-gallery"
        tabIndex={0}
        onKeyDown={handleGalleryKeyDown}
        aria-label={t(`${title} screenshot gallery`, `${title} 截图图库`)}
      >
        <button
          ref={stageBtnRef}
          type="button"
          className="screening-stage"
          onClick={() => setLightboxOpen(true)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          aria-label={t(`Enlarge ${currentAlt}`, `放大查看${currentAlt}`)}
        >
          <img key={images[index]} src={images[index]} alt={currentAlt} />
        </button>

        <figcaption className="screening-controls">
          <span className="mono-meta" aria-live="polite">
            {t(`FRAME ${pad(index + 1)} / ${pad(count)}`, `画面 ${pad(index + 1)} / ${pad(count)}`)}
          </span>

          <div className="screening-btns">
            <a
              className="hairline-link"
              href={images[index]}
              target="_blank"
              rel="noreferrer"
              style={{ marginRight: "0.75rem" }}
            >
              {t("Full size", "查看原图")} <ArrowUpRight size={13} aria-hidden="true" />
            </a>

            {count > 1 && (
              <>
                <button
                  type="button"
                  className="icon-square"
                  aria-label={t("Previous frame", "上一张")}
                  onClick={() => setIndex((i) => (i - 1 + count) % count)}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="icon-square"
                  aria-label={t("Next frame", "下一张")}
                  onClick={() => setIndex((i) => (i + 1) % count)}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </figcaption>

        {count > 1 && (
          <div className="screening-thumbs" role="group" aria-label={t("Select frame", "选择截图")}>
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                className="thumb-btn"
                aria-current={i === index ? "true" : undefined}
                aria-label={t(`Frame ${i + 1}`, `第 ${i + 1} 张`)}
                onClick={() => setIndex(i)}
              >
                <img src={src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </figure>

      {lightboxOpen &&
        createPortal(
          <div
            className="lightbox-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={currentAlt}
            onClick={() => {
              setLightboxOpen(false);
              stageBtnRef.current?.focus();
            }}
          >
            <button
              ref={closeBtnRef}
              type="button"
              className="lightbox-close"
              aria-label={t("Close image preview", "关闭放大预览")}
              onClick={(e) => {
                e.stopPropagation();
                setLightboxOpen(false);
                stageBtnRef.current?.focus();
              }}
            >
              <X size={20} aria-hidden="true" />
            </button>

            <img
              className="lightbox-img"
              src={images[index]}
              alt={currentAlt}
              onClick={(e) => e.stopPropagation()}
            />

            {count > 1 && (
              <div className="lightbox-nav" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  className="icon-square"
                  aria-label={t("Previous frame", "上一张")}
                  onClick={() => setIndex((i) => (i - 1 + count) % count)}
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <span className="mono-meta">
                  {pad(index + 1)} / {pad(count)}
                </span>
                <button
                  type="button"
                  className="icon-square"
                  aria-label={t("Next frame", "下一张")}
                  onClick={() => setIndex((i) => (i + 1) % count)}
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
