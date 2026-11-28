import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { FieldError } from "@/components/common/FieldError";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// Reusable form input with label, left icon, optional password toggle, and error message.
export function IconField({
  id,
  label,
  icon: Icon,
  required = false,
  error,
  isPassword = false,
  type = "text",
  inputClassName,
  labelClassName,
  rightButton,
  ...inputProps
}) {
  const [showPassword, setShowPassword] = useState(false);
  const inputType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="space-y-0.5 2xl:space-y-1">
      <Label
        htmlFor={id}
        className={cn("text-[11px] font-semibold text-slate-800 2xl:text-xs", labelClassName)}
      >
        {label} {required && <span className="text-destructive">*</span>}
      </Label>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Icon
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400 2xl:h-4 2xl:w-4"
            aria-hidden
          />

          <Input
            id={id}
            type={inputType}
            aria-invalid={!!error}
            className={cn(
              "h-8 rounded-lg border-slate-200 bg-white pl-8 text-xs sm:text-sm 2xl:h-10 2xl:pl-9",
              isPassword && "pr-9 2xl:pr-10",
              inputClassName,
            )}
            {...inputProps}
          />

          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-[#082B70]"
            >
              {showPassword ? (
                <Eye className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 2xl:h-4 2xl:w-4" />
              )}
            </button>
          )}
        </div>

        {rightButton}
      </div>

      <FieldError message={error} />
    </div>
  );
}
