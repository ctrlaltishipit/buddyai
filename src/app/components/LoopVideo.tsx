/**
 * LoopVideo: a short, silent product clip that behaves like a GIF.
 *
 * Served as WebM + MP4 (an 11 MB GIF becomes under 1 MB), muted, looping and
 * inline so phones play it in place. It plays only while it is on screen,
 * and for people who ask for reduced motion it does not start on its own:
 * they see the poster and can press play.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

export interface LoopVideoProps {
  /** Path without extension, e.g. "/media/journal-flow" (expects .webm, .mp4 and -poster.jpg). */
  src: string;
  /** What the clip shows, read by screen readers. */
  label: string;
  width: number;
  height: number;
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

export function LoopVideo({ src, label, width, height, className, style }: LoopVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduced] = useState(prefersReducedMotion);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) void el.play().catch(() => undefined);
        else el.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <video
      ref={ref}
      className={className}
      style={{ display: "block", width: "100%", height: "auto", ...style }}
      width={width}
      height={height}
      poster={`${src}-poster.jpg`}
      muted
      loop
      playsInline
      preload={reduced ? "none" : "metadata"}
      controls={reduced}
      aria-label={label}
    >
      <source src={`${src}.webm`} type="video/webm" />
      <source src={`${src}.mp4`} type="video/mp4" />
    </video>
  );
}

export default LoopVideo;
