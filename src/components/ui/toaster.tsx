import { useToast } from "@/hooks/use-toast";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "@/components/ui/toast";

const MOJIBAKE_REPLACEMENTS: Array<[string, string]> = [
  ["ÃƒÆ’Ã‚Â¡", "á"],
  ["ÃƒÆ’Ã‚Â©", "é"],
  ["ÃƒÆ’Ã‚Â­", "í"],
  ["ÃƒÆ’Ã‚Â³", "ó"],
  ["ÃƒÆ’Ã‚Âº", "ú"],
  ["ÃƒÆ’Ã‚Â±", "ñ"],
  ["ÃƒÆ’Ã¢â‚¬Å“", "Ó"],
  ["ÃƒÂ¡", "á"],
  ["ÃƒÂ©", "é"],
  ["ÃƒÂ­", "í"],
  ["ÃƒÂ³", "ó"],
  ["ÃƒÂº", "ú"],
  ["ÃƒÂ±", "ñ"],
  ["Ãƒâ€œ", "Ó"],
  ["Ã¡", "á"],
  ["Ã©", "é"],
  ["Ã­", "í"],
  ["Ã³", "ó"],
  ["Ãº", "ú"],
  ["Ã±", "ñ"],
  ["Ã“", "Ó"],
  ["Â¿", "¿"],
  ["Â¡", "¡"],
];

function normalizeToastNode(node: React.ReactNode): React.ReactNode {
  if (typeof node !== "string") {
    return node;
  }

  let normalized = node;
  let previous = "";

  while (normalized !== previous) {
    previous = normalized;
    for (const [from, to] of MOJIBAKE_REPLACEMENTS) {
      normalized = normalized.split(from).join(to);
    }
  }

  return normalized;
}

export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="grid gap-1">
              {title && <ToastTitle>{normalizeToastNode(title)}</ToastTitle>}
              {description && <ToastDescription>{normalizeToastNode(description)}</ToastDescription>}
            </div>
            {action}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
