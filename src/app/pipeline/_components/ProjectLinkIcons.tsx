import type { MouseEvent } from "react";
import { Github } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProjectLinkIconsProps {
  lovableUrl?: string | null;
  githubUrl?: string | null;
  className?: string;
  buttonClassName?: string;
}

function toExternalUrl(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim();
  if (!raw) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    return parsed.toString();
  } catch {
    return null;
  }
}

function LovableHeartIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="project-link-lovable-heart-gradient" x1="3" y1="5" x2="22" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF8A00" />
          <stop offset="52%" stopColor="#FF4D6D" />
          <stop offset="100%" stopColor="#5E8CFF" />
        </linearGradient>
      </defs>
      <path
        d="M12 20.2C11.7 20.2 11.4 20.1 11.2 19.9L5.7 14.8C3.2 12.5 2 10.8 2 8.6C2 5.7 4.2 3.5 7.1 3.5C8.9 3.5 10.5 4.3 11.5 5.7C11.7 5.9 12 5.9 12.2 5.7C13.2 4.3 14.8 3.5 16.6 3.5C19.5 3.5 21.7 5.7 21.7 8.6C21.7 10.8 20.5 12.5 18 14.8L12.5 19.9C12.3 20.1 12.1 20.2 12 20.2Z"
        stroke="url(#project-link-lovable-heart-gradient)"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function onExternalClick(event: MouseEvent<HTMLElement>, href: string | null) {
  event.stopPropagation();
  if (!href) {
    return;
  }

  window.open(href, "_blank", "noopener,noreferrer");
}

export function ProjectLinkIcons({
  lovableUrl,
  githubUrl,
  className,
  buttonClassName,
}: ProjectLinkIconsProps) {
  const lovableHref = toExternalUrl(lovableUrl);
  const githubHref = toExternalUrl(githubUrl);

  return (
    <div className={cn("inline-flex items-center gap-1", className)}>
      <Button
        type="button"
        size="sm"
        variant={lovableHref ? "outline" : "ghost"}
        className={cn("h-7 w-7 p-0", buttonClassName)}
        onClick={(event) => onExternalClick(event, lovableHref)}
        aria-label={lovableHref ? "Abrir link de Lovable" : "Sin link de Lovable"}
        title={lovableHref ? "Abrir Lovable" : "Sin link de Lovable"}
        disabled={!lovableHref}
      >
        <LovableHeartIcon className="h-3.5 w-3.5" />
      </Button>

      <Button
        type="button"
        size="sm"
        variant={githubHref ? "outline" : "ghost"}
        className={cn("h-7 w-7 p-0", buttonClassName)}
        onClick={(event) => onExternalClick(event, githubHref)}
        aria-label={githubHref ? "Abrir link de GitHub" : "Sin link de GitHub"}
        title={githubHref ? "Abrir GitHub" : "Sin link de GitHub"}
        disabled={!githubHref}
      >
        <Github className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
