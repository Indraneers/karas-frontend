/** Logo to show for an app config: the backend-signed URL (uploads are in a private bucket). */
export function getLogoSrc(config: { logoUrl?: string | null }) {
  return config.logoUrl || undefined;
}
