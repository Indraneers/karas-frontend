import { T } from "@/lib/i18n";


export function AuditInfo({ label, children } : { label: string, children: React.ReactNode }) {
  return (
    <div className="font-normal text-md xl:text-xl">
      <div className="font-normal text-muted-foreground text-xs"><T>{label}</T></div>
      {children}
    </div>
  );
}