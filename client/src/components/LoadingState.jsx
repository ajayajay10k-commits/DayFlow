export function LoadingState({ label = 'Loading your habits' }) {
  return <div className="loading-state" role="status"><span className="spinner" />{label}</div>
}

export function ErrorMessage({ children, onRetry }) {
  if (!children) return null
  return <div className="error-message" role="alert"><span>{children}</span>{onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}</div>
}
