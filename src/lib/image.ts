export function getImageUrl(img: string) {
  return import.meta.env.VITE_MINIO_URL + '/' + import.meta.env.VITE_BUCKET_NAME + img;
}
/** Logo to show for an app config: backend-signed URL, else the legacy public MinIO path. */
export function getLogoSrc(config: { logo?: string; logoUrl?: string | null }) {
  if (config.logoUrl) return config.logoUrl;
  return config.logo ? getImageUrl(config.logo) : undefined;
}
