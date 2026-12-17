import "./WaveLoader.css";

export default function WaveLoader({
  label = "Loading",
  className = "",
  style,
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      className={`wave-loader ${className}`}
      style={style}
    >
      {Array.from({ length: 60 }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          style={{ animationDelay: `${-Math.abs(index - 29.5) * 0.035}s` }}
        />
      ))}
    </div>
  );
}
