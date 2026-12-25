interface ErrorAlertProps {
  message: string;
  compact?: boolean;
}

export function ErrorAlert({ message, compact = false }: ErrorAlertProps) {
  return (
    <div
      role="alert"
      className={
        compact
          ? "rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          : "rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
      }
    >
      {message}
    </div>
  );
}
