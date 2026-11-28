import { Toaster as Sonner } from "sonner";

const Toaster = ({ ...props }) => {
  return (
    <Sonner
      richColors
      className="toaster group"
      style={{
        "--normal-bg": "var(--background)",
        "--normal-text": "var(--foreground)",
        "--normal-border": "var(--border)",
        "--success-bg": "var(--success)",
        "--success-text": "var(--success-foreground)",
        "--success-border": "var(--success)",
        "--error-bg": "var(--destructive)",
        "--error-text": "var(--destructive-foreground)",
        "--error-border": "var(--destructive)",
        "--info-bg": "var(--navy)",
        "--info-text": "var(--navy-foreground)",
        "--info-border": "var(--navy)",
      }}
      toastOptions={{
        classNames: {
          toast: "group toast shadow-lg",
          description: "group-[.toast]:text-current/90",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
