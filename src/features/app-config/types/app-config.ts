export interface AppConfig {
  id: number;
  branchNameEn: string;
  branchNameKh: string;
  logo: string;
  /** short-lived signed URL for `logo`, set by the backend (storage is private) */
  logoUrl?: string | null;
  addressEn: string;
  addressKh: string;
  phoneNumbers: string[];
}