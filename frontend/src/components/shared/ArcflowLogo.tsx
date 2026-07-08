export default function ArcflowLogo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#7C5CFF" />
      <path
        d="M8 22V10l8 6 8-6v12h-3.5V14.5L16 19l-4.5-3V22H8z"
        fill="white"
      />
      <circle cx="22" cy="9" r="2" fill="#C4B5FD" />
    </svg>
  );
}
