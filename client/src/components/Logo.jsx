// Two linked rings: two people, one connection.
export default function Logo({ size = 32, light = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="12" cy="16" r="8" stroke={light ? "#ffffff" : "#2563eb"} strokeWidth="3.5" />
      <circle cx="20" cy="16" r="8" stroke="#93c5fd" strokeWidth="3.5" />
    </svg>
  );
}
