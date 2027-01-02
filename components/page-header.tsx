import type { ReactNode } from "react";
import { HexField } from "@/components/hex-field";
import { SceneArt } from "@/components/scene-art";
import type { SceneName } from "@/lib/scene/scenes";
import { cn } from "@/lib/cn";

interface PageHeaderProps {
  label: string;
  title: ReactNode;
  children?: ReactNode;
  /** Optional live illustration beside the title. Left out on phones, where it only pushes content down. */
  scene?: SceneName;
  sceneLabel?: string;
}

export function PageHeader({ label, title, children, scene, sceneLabel }: PageHeaderProps) {
  return (
    <header className="relative isolate -mt-4 mb-8 grid items-center gap-x-12 border-b border-border pb-6 md:grid-cols-[minmax(0,1fr)_16rem]">
      <HexField
        seed={label}
        height={220}
        // With an illustration, it fades out before reaching it.
        className={cn(
          "-inset-x-6 -top-8 bottom-0 max-md:opacity-50",
          scene && "md:[--hex-end:86%] md:[--hex-peak:72%]",
        )}
      />
      <div className="max-w-2xl">
        <p className="eyebrow mb-3">{label}</p>
        <h1 className="text-[clamp(2.25rem,4vw,3rem)] leading-[0.92] wrap-break-word">{title}</h1>
        {children && <div className="mt-3 leading-relaxed text-muted-foreground">{children}</div>}
      </div>
      {scene && (
        <SceneArt
          scene={scene}
          // The drawing has air around it, so it can overhang and not set the height.
          className="-my-12 aspect-square w-64 justify-self-end max-md:hidden"
          label={sceneLabel ?? ""}
        />
      )}
    </header>
  );
}
