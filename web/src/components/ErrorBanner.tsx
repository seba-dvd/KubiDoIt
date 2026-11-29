interface ErrorBannerProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

/** An error message with one button (e.g. „Reîncearcă” or „Închide”). Screen readers announce it. */
export function ErrorBanner({ message, actionLabel, onAction }: ErrorBannerProps) {
  return (
    <div className="banner banner--error" role="alert">
      <p>{message}</p>
      <button type="button" className="btn btn--small" onClick={onAction}>
        {actionLabel}
      </button>
    </div>
  );
}
