function Skeleton({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-white/10 ${className}`}
    />
  )
}

export default Skeleton
