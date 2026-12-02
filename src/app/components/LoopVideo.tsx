/**
 * LoopVideo: a short, silent clip from the launch film that behaves like a GIF.
 *
 * Files live in public/media/film/<name>.mp4 with a still <name>.jpg beside it
 * (1280 px, muted, cut to loop). Nothing is fetched until the clip is within
 * 200 px of the screen; it plays while visible and pauses when scrolled away.
 * The box keeps a 16:9 shape so nothing jumps while it loads. Visitors who
 * prefer reduced motion get the still, and can press play if they want to.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

const FILM = (name: string) => ({ src: `/media/film/${name}.mp4`, poster: `/media/film/${name}.jpg` });

export interface LoopVideoProps {
  /** Clip name in public/media/film, without extension. */
  name: string;
  /** What the clip shows, read by screen readers. */
  label: string;
  /** Corner radius, to match the cards around it. */
  radius?: number;
  className?: string;
  style?: CSSProperties;
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  } catch {
    return false;
  }
}

export function LoopVideo({ name, label, radius = 20, className, style }: LoopVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced] = useState(prefersReducedMotion);
  const [near, setNear] = useState(false);
  const { src, poster } = FILM(name);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          void el.play().catch(() => undefined);
        } else {
          el.pause();
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <video
      ref={ref}
      className={className}
      style={{
        display: "block",
        width: "100%",
        height: "auto",
        aspectRatio: "16 / 9",
        objectFit: "cover",
        borderRadius: radius,
        background: "#0A0908",
        ...style,
      }}
      width={1280}
      height={720}
      // The source is attached once the clip is near the screen. With reduced
      // motion it is attached at once, but preload="none" fetches nothing
      // until the visitor presses play.
      src={near || reduced ? src : undefined}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay={!reduced}
      preload="none"
      controls={reduced}
      aria-label={label}
    />
  );
}

export default LoopVideo;
