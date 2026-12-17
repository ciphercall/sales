import React from "react";

const squares = Array.from({ length: 10 }, (_, i) => i + 1);

export default function SpinnerSquare({ gradient = false }) {
  return (
    <div
      className="flex items-center justify-center"
      role="status"
      aria-label="Loading orders"
    >
      <div className="flex h-6 w-[220px] items-end gap-1">
        {squares.map((square) => (
          <div
            key={square}
            className="chicks-equalizer-bar w-4 rounded-md bg-blue-500"
            style={{
              ...(gradient
                ? {
                    background: `linear-gradient(180deg, hsl(${165 + square * 13} 85% 65%), hsl(${195 + square * 13} 80% 48%))`,
                    boxShadow: "0 2px 9px rgba(99,102,241,0.2)",
                  }
                : {}),
              height: "1.5rem", // h-10
              animation: "equalizer 1s ease-in-out infinite",
              animationDelay: `${square * 0.1}s`,
            }}
          ></div>
        ))}
      </div>

      <style>{`
        @media (prefers-reduced-motion: reduce) {
          .chicks-equalizer-bar { animation: none !important; }
        }
        @keyframes equalizer {
          0%,
          100% {
            transform: scaleY(0.3);
          }
          50% {
            transform: scaleY(1);
          }
        }
      `}</style>
    </div>
  );
}
