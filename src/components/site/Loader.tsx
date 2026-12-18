type LoaderProps = {
  progress: number
  leaving: boolean
}

export function Loader({ progress, leaving }: LoaderProps) {
  const value = Math.min(100, Math.max(0, Math.round(progress)))
  const count = String(value).padStart(3, "0")

  return (
    <div className={leaving ? "loader is-leaving" : "loader"} aria-hidden={leaving}>
      <div
        className="loader-bar"
        role="progressbar"
        aria-label="Loading"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      />
      <p className="loader-count">{count}</p>
    </div>
  )
}
