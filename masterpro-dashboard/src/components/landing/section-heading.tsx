import { cn } from "@/lib/utils";

interface Props {
  title: string;
  intro?: string;
  className?: string;
}

/** Judul seksi landing: h2 + paragraf pengantar. */
export function SectionHeading({ title, intro, className }: Props) {
  return (
    <div className={cn("max-w-3xl", className)}>
      <h2 className="font-display text-[clamp(1.75rem,4vw,2.7rem)] leading-[1.15] font-extrabold tracking-tight text-balance text-navy-900">
        {title}
      </h2>
      {intro ? (
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">{intro}</p>
      ) : null}
    </div>
  );
}
