/**
 * The care line every signed-in screen ends with. In India it names Tele
 * MANAS, the free 24x7 line, with a tap-to-call link. Elsewhere it points to
 * the Region setting, which picks the helplines the crisis screen shows.
 * Sources for the number: Press Information Bureau, "Understanding Mental
 * Health", 9 Nov 2025; WHO Country Office for India, Rapid Assessment Report
 * on Tele MANAS, 2024, p.21.
 */
import clsx from "clsx";
import type { Region } from "../lib/types";

export function CareLine({
  region,
  tone = "light",
  className,
}: {
  region?: Region | null;
  tone?: "light" | "dark";
  className?: string;
}) {
  const color = tone === "dark" ? "text-fog" : "text-app-sub";
  const link =
    "underline underline-offset-2 text-inherit max-[720px]:inline-flex max-[720px]:min-h-[44px] max-[720px]:items-center";
  return (
    <p className={clsx("m-0 text-[12px] leading-[1.6]", color, className)}>
      buddy is not a substitute for professional care.{" "}
      {region === "US" || region === "OTHER" ? (
        <>If you're in crisis, the Region setting shows helplines for where you are.</>
      ) : (
        <>
          In India, Tele MANAS is free and open 24x7 on{" "}
          <a href="tel:14416" className={link}>
            14416
          </a>
          .
        </>
      )}
    </p>
  );
}

export default CareLine;
