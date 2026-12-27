type BeeMascotProps = {
  size?: number;
  className?: string;
  mood?: "happy" | "cheer" | "thinking";
};

/**
 * Simple original SVG bee mascot (ANI-04: no copyrighted characters).
 */
export function BeeMascot({
  size = 88,
  className,
  mood = "happy",
}: BeeMascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      role="img"
      aria-label="Chú ong LittleLearn"
      className={className}
    >
      {/* Wings */}
      <ellipse
        cx="40"
        cy="34"
        rx="18"
        ry="12"
        transform="rotate(-22 40 34)"
        fill="#E0F2FE"
        stroke="#0284C7"
        strokeWidth="3"
      />
      <ellipse
        cx="80"
        cy="34"
        rx="18"
        ry="12"
        transform="rotate(22 80 34)"
        fill="#E0F2FE"
        stroke="#0284C7"
        strokeWidth="3"
      />
      {/* Antennae */}
      <path
        d="M46 32 C42 18, 34 16, 30 18"
        stroke="#1E293B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="29" cy="18" r="4" fill="#F59E0B" stroke="#1E293B" strokeWidth="2.5" />
      <path
        d="M74 32 C78 18, 86 16, 90 18"
        stroke="#1E293B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="91" cy="18" r="4" fill="#F59E0B" stroke="#1E293B" strokeWidth="2.5" />
      {/* Body */}
      <ellipse
        cx="60"
        cy="68"
        rx="34"
        ry="30"
        fill="#FBBF24"
        stroke="#1E293B"
        strokeWidth="4"
      />
      {/* Stripes */}
      <path d="M30 62 H90" stroke="#1E293B" strokeWidth="8" strokeLinecap="round" />
      <path d="M32 78 H88" stroke="#1E293B" strokeWidth="7" strokeLinecap="round" />
      {/* Face area */}
      <ellipse cx="60" cy="54" rx="22" ry="14" fill="#FEF3C7" />
      {/* Eyes */}
      <circle cx="51" cy="52" r="4" fill="#0F172A" />
      <circle cx="69" cy="52" r="4" fill="#0F172A" />
      <circle cx="52.5" cy="50.5" r="1.4" fill="#FFFFFF" />
      <circle cx="70.5" cy="50.5" r="1.4" fill="#FFFFFF" />
      {/* Cheeks */}
      <ellipse cx="43" cy="57" rx="4" ry="2.5" fill="#FDBA74" />
      <ellipse cx="77" cy="57" rx="4" ry="2.5" fill="#FDBA74" />
      {/* Mouth */}
      {mood === "thinking" ? (
        <path
          d="M55 60 H65"
          stroke="#0F172A"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ) : mood === "cheer" ? (
        <path
          d="M52 58 Q60 67 68 58"
          stroke="#0F172A"
          strokeWidth="3"
          strokeLinecap="round"
          fill="#F97316"
        />
      ) : (
        <path
          d="M53 58 Q60 64 67 58"
          stroke="#0F172A"
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      )}
      {/* Stinger */}
      <path d="M56 98 L60 108 L64 98 Z" fill="#1E293B" />
    </svg>
  );
}
