import { AppConfig } from "@/features/app-config/types/app-config";

export function CompanyLogoName({ config } : { config: AppConfig }) {
  return (
    <div>
      <div className="mb-2 font-display text-4xl leading-[1.8]">វិក្កយបត្រ</div>
      <h2 className="font-bold text-2xl">{config.branchNameEn}</h2>
      <h2 className="font-display text-xs">{config.branchNameKh}</h2>
    </div>
  );
}