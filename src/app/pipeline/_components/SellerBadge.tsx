import { cn } from "@/lib/utils";
import { getSellerInitials } from "../_lib/sellers";

interface SellerBadgeProps {
  name: string;
  showName?: boolean;
  className?: string;
  avatarClassName?: string;
  nameClassName?: string;
}

export function SellerBadge({
  name,
  showName = true,
  className,
  avatarClassName,
  nameClassName,
}: SellerBadgeProps) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2", className)}>
      <span
        className={cn(
          "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#050824] via-[#0a0f3a] to-[#050824] shadow-sm",
          avatarClassName,
        )}
      >
        <span className="font-michroma text-[9px] font-semibold leading-none text-gradient-light">
          {getSellerInitials(name)}
        </span>
      </span>
      {showName ? <span className={cn("min-w-0 truncate", nameClassName)}>{name}</span> : null}
    </span>
  );
}
