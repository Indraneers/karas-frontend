import { Logo } from "@/components/logo";
import { getLogoSrc } from "@/lib/image";
import { AppConfig } from "@/features/app-config/types/app-config";

export function CompanyLogoName({ config } : { config: AppConfig }) {
  return (
    <div>
      <Logo src={getLogoSrc(config)} className="h-24 mb-2" />
      <h2 className="font-bold text-2xl">{config.branchNameEn}</h2>
      <h2 className="font-letterhead text-xs">{config.branchNameKh}</h2>
    </div>
  );
}