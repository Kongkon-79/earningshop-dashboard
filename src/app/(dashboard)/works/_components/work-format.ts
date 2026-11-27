const rewardFormatter = new Intl.NumberFormat("bn-BD", { maximumFractionDigits: 2 });
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Dhaka",
});
const dateInputFormatter = new Intl.DateTimeFormat("sv-SE", {
  day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Dhaka",
});

export function formatWorkReward(amount: number) {
  return `৳ ${rewardFormatter.format(amount)}`;
}

export function formatWorkDate(value: string) {
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? dateFormatter.format(timestamp) : undefined;
}

export function workDateInputValue(value?: string) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isFinite(timestamp) ? dateInputFormatter.format(timestamp) : "";
}
