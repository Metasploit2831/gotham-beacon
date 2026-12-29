export const batPath =
  "M6 43 C17 24 31 17 47 16 C42 23 42 33 53 37 C60 40 67 40 73 36 L77 16 L82 26 L88 26 L93 16 L97 36 C103 40 110 40 117 37 C128 33 128 23 123 16 C139 17 153 24 164 43 C150 39 139 43 136 55 C122 49 111 53 108 63 C97 60 89 69 85 81 C81 69 73 60 62 63 C59 53 48 49 34 55 C31 43 20 39 6 43 Z";
export function BatGlyph({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 170 92"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={batPath} />
    </svg>
  );
}
