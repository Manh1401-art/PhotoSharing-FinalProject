export const fullName = (user) =>
  user ? `${user.first_name} ${user.last_name}` : "";
export const initials = (user) => `${user.first_name[0]}${user.last_name[0]}`;
export function formatDate(value) {
  // Starter dates have no timezone and sometimes a one-digit hour.
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2}):(\d{2})$/,
  );
  const date = match
    ? new Date(
        +match[1],
        +match[2] - 1,
        +match[3],
        +match[4],
        +match[5],
        +match[6],
      )
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : new Intl.DateTimeFormat("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
}
