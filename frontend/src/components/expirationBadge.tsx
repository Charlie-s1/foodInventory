const dayInMilliseconds = 1000 * 60 * 60 * 24;

function getBadgeColor(diffDays: number): string {
  if (diffDays < 0) return "bg-black text-white";
  if (diffDays === 0) return "bg-red-100 text-red-800";
  if (diffDays === 1) return "bg-orange-100 text-orange-800";
  if (diffDays <= 7) return "bg-yellow-100 text-yellow-800";
  if (diffDays <= 30) return "bg-blue-100 text-blue-800";
  return "bg-green-100 text-green-800";
}

function formatExpirationDate(timestamp: number, diffDays: number): string {
  if (diffDays < 0) {
    const daysAgo = Math.abs(diffDays);
    return `${daysAgo} day${daysAgo !== 1 ? "s" : ""} ago`;
  }
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === 7) return "In one week";
  if (diffDays < 7) return `In ${diffDays} day${diffDays !== 1 ? "s" : ""}`;

  const date = new Date(timestamp);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
}

export function getExpirationBadge(expiresAt?: string | number | null) {
  if (expiresAt === undefined || expiresAt === null || expiresAt === "") {
    return { text: "No expiry", className: "bg-gray-100 text-gray-500" };
  }

  const numericTimestamp = Number(expiresAt);
  const timestamp = Number.isFinite(numericTimestamp)
    ? numericTimestamp
    : new Date(expiresAt).getTime();
  const diffDays = Math.ceil((timestamp - Date.now()) / dayInMilliseconds);

  return {
    text: `Exp: ${formatExpirationDate(timestamp, diffDays)}`,
    className: getBadgeColor(diffDays),
  };
}
