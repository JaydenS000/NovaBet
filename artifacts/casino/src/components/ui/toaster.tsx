import { useToast } from "@/hooks/use-toast";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";
import { CheckCircle2, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  default: Info,
  success: CheckCircle2,
  destructive: AlertCircle,
  warning: AlertTriangle,
};

const VARIANT_ICON_COLORS: Record<string, string> = {
  default: "text-blue-400",
  success: "text-emerald-400",
  destructive: "text-red-400",
  warning: "text-amber-400",
};

export function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        const resolvedVariant = (variant as string) ?? "default";
        const Icon = VARIANT_ICONS[resolvedVariant] ?? Info;
        const iconColor = VARIANT_ICON_COLORS[resolvedVariant] ?? "text-blue-400";

        return (
          <Toast key={id} {...props} variant={variant}>
            <div className="flex items-start gap-3">
              <Icon className={cn("w-5 h-5 flex-shrink-0 mt-0.5", iconColor)} />
              <div className="flex-1 min-w-0">
                {title && <ToastTitle>{title}</ToastTitle>}
                {description && <ToastDescription>{description}</ToastDescription>}
              </div>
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
