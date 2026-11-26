export function storefrontUrl(path = "/") {
  const configuredUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL;
  if (!configuredUrl) return undefined;

  try {
    const url = new URL(configuredUrl);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    return new URL(path, url.origin).href;
  } catch {
    return undefined;
  }
}
