import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { PrefixedCurrencyInput } from "@/components/prefixed-currency-input";
import { FormSearchPaginated } from "@/components/form-search-paginated";
import { cn } from "@/lib/utils";
import { toApiError } from "@/lib/api-error";
import { EditTarget, useEditSheet } from "./store";
import { createAutoService, deleteAutoService, getAutoServiceById, updateAutoService } from "@/features/service/api/auto-services";
import { createCustomer, deleteCustomer, getCustomerById, getCustomers, updateCustomer } from "@/features/customer/api/customer";
import { createVehicle, deleteVehicle, getVehicleById, updateVehicle } from "@/features/vehicle/api/vehicle";
import { ServiceDto } from "@/features/service/types/service.dto";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { vehiclePickerTypes } from "@/features/vehicle/utils/vehicle";
import { T, trNow, useTr } from "@/lib/i18n";

/** Mounted once in the dashboard layout. */
export function EditSheets() {
  const { target, close } = useEditSheet();
  const [shown, setShown] = useState<EditTarget | null>(target);
  // keep the last target while the sheet slides out
  useEffect(() => {
    if (target) setShown(target);
  }, [target]);

  return (
    <Sheet open={!!target} onOpenChange={(o) => !o && close()}>
      <SheetContent>
        {shown?.kind === "service" && <ServiceBody key={`s-${shown.id ?? "new"}`} id={shown.id} />}
        {shown?.kind === "customer" && <CustomerBody key={`c-${shown.id ?? "new"}`} id={shown.id} />}
        {shown?.kind === "vehicle" && <VehicleBody key={`v-${shown.id ?? "new"}`} id={shown.id} customer={shown.customer} onSaved={shown.onSaved} />}
      </SheetContent>
    </Sheet>
  );
}

/* ── Shell ───────────────────────────────────────────────────────── */

function Shell({
  title,
  sub,
  loading,
  saving,
  canSave,
  onSave,
  onDelete,
  children,
}: {
  title: string;
  sub?: string;
  loading?: boolean;
  saving?: boolean;
  canSave: boolean;
  onSave: () => void;
  onDelete?: () => void;
  children: React.ReactNode;
}) {
  const { close } = useEditSheet();
  const tr = useTr();
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(false), 3000);
    return () => clearTimeout(t);
  }, [sure]);

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave && !saving) onSave();
      }}
    >
      <SheetHeader>
        <SheetTitle>{tr(title)}</SheetTitle>
        <SheetDescription className={cn(!sub && "sr-only")}>{tr(sub ?? title)}</SheetDescription>
      </SheetHeader>
      <SheetBody className="space-y-5">
        {loading ? (
          <>
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-16 rounded-xl" />
          </>
        ) : (
          children
        )}
      </SheetBody>
      <SheetFooter>
        {onDelete && (
          <Button
            type="button"
            variant="ghost"
            className={cn("-ml-3 h-11 rounded-full px-3 text-destructive hover:text-destructive", sure && "bg-danger-soft")}
            onClick={() => (sure ? onDelete() : setSure(true))}
          >
            <Trash2 /> {tr(sure ? "Tap again to delete" : "Delete")}
          </Button>
        )}
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="ghost" className="h-11 rounded-full px-5" onClick={close}>
            {tr("Cancel")}
          </Button>
          <Button type="submit" disabled={!canSave || saving || loading} className="h-11 rounded-full px-6">
            {tr(saving ? "Saving…" : "Save")}
          </Button>
        </div>
      </SheetFooter>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between text-sm font-medium">
        <T>{label}</T>
        {hint && <span className="text-xs font-normal text-muted-foreground"><T>{hint}</T></span>}
      </span>
      {children}
    </label>
  );
}

const inputCls = "h-11 rounded-xl bg-card text-[15px]";

/** Save/delete plumbing shared by the three sheets. */
function useRecord<T>(opts: {
  what: string;
  listPath: string;
  id?: string;
  save: (v: T) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
}) {
  const qc = useQueryClient();
  const { close } = useEditSheet();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const what = () => trNow(opts.what);
  const What = () => trNow(cap(opts.what));
  const fail = (e: unknown) => toast.error(toApiError(e).message || trNow("Couldn't save the {what}", { what: what() }));
  const save = useMutation({
    mutationFn: opts.save,
    onSuccess: () => {
      void qc.invalidateQueries();
      toast.success(opts.id ? trNow("{What} saved", { What: What() }) : trNow("{What} added", { What: What() }));
      close();
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => opts.remove(opts.id!),
    onSuccess: () => {
      void qc.invalidateQueries();
      toast.success(trNow("{What} deleted", { What: What() }));
      close();
      if (opts.id && pathname.includes(opts.id)) navigate({ to: opts.listPath });
    },
    onError: (e) => toast.error(toApiError(e).message || trNow("Couldn't delete the {what}", { what: what() })),
  });
  return { save, remove };
}

/** "-" is how an unknown value is stored; a form shows it as empty. */
const typed = (s?: string | null) => (!s || s.trim() === "-" ? "" : s);

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/* ── Service ─────────────────────────────────────────────────────── */

function ServiceBody({ id }: { id?: string }) {
  const { data, isLoading } = useQuery({ queryKey: ["service-" + id], queryFn: () => getAutoServiceById(id!), enabled: !!id });
  const tr = useTr();
  const [v, setV] = useState<ServiceDto>({ id: "", name: "", price: 0, active: true });
  useEffect(() => data && setV(data), [data]);
  const { save, remove } = useRecord<ServiceDto>({
    what: "service",
    listPath: "/services",
    id,
    save: (dto) => (id ? updateAutoService(id, dto) : createAutoService({ ...dto, id: "" })),
    remove: deleteAutoService,
  });
  return (
    <Shell
      title={id ? "Edit service" : "New service"}
      sub="Labour you charge for. You can still change the price on each sale."
      loading={!!id && isLoading}
      saving={save.isPending}
      canSave={v.name.trim().length >= 2}
      onSave={() => save.mutate({ ...v, name: v.name.trim() })}
      onDelete={id ? () => remove.mutate() : undefined}
    >
      <Field label="Name">
        <Input autoFocus className={inputCls} placeholder={tr("Oil change")} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label="Price">
        <PrefixedCurrencyInput
          value={v.price}
          onValueChange={(price) => setV({ ...v, price })}
          className="h-11 w-full rounded-xl border-input bg-card px-3 text-[15px] font-semibold tabular-nums focus-within:ring-2 focus-within:ring-ring/40"
        />
      </Field>
      <div className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
        <div>
          <div className="text-sm font-medium"><T>Show in new sale</T></div>
          <div className="text-xs text-muted-foreground"><T>Turn off to hide it without deleting.</T></div>
        </div>
        <Switch checked={v.active} onCheckedChange={(active) => setV({ ...v, active })} />
      </div>
    </Shell>
  );
}

/* ── Customer ────────────────────────────────────────────────────── */

function CustomerBody({ id }: { id?: string }) {
  const { data, isLoading } = useQuery({ queryKey: ["customer-" + id], queryFn: () => getCustomerById(id!), enabled: !!id });
  const [v, setV] = useState<CustomerDto>({ id: "", name: "", contact: "", address: "", note: "" });
  useEffect(() => data && setV({ ...data, note: data.note ?? "", address: data.address ?? "", contact: data.contact ?? "" }), [data]);
  const { save, remove } = useRecord<CustomerDto>({
    what: "customer",
    listPath: "/customers",
    id,
    save: (dto) => (id ? updateCustomer(id, dto) : createCustomer(dto)),
    remove: deleteCustomer,
  });
  return (
    <Shell
      title={id ? "Edit customer" : "New customer"}
      loading={!!id && isLoading}
      saving={save.isPending}
      canSave={v.name.trim().length >= 1}
      onSave={() => save.mutate({ ...v, name: v.name.trim(), contact: v.contact.trim() })}
      onDelete={id ? () => remove.mutate() : undefined}
    >
      <Field label="Name">
        <Input autoFocus className={inputCls} placeholder="Sok Dara" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
      </Field>
      <Field label="Phone">
        <Input className={cn(inputCls, "tabular-nums")} inputMode="tel" placeholder="012 345 678" value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} />
      </Field>
      <Field label="Address" hint="Optional">
        <Input className={inputCls} value={v.address} onChange={(e) => setV({ ...v, address: e.target.value })} />
      </Field>
      <Field label="Note" hint="Optional">
        <Textarea className="min-h-24 rounded-xl bg-card text-[15px]" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
      </Field>
    </Shell>
  );
}

/* ── Vehicle ─────────────────────────────────────────────────────── */

const emptyCustomer: CustomerDto = { id: "", name: "", contact: "", address: "", note: "" };

function VehicleBody({ id, customer, onSaved }: { id?: string; customer?: CustomerDto; onSaved?: (v: VehicleDto) => void }) {
  const { data, isLoading } = useQuery({ queryKey: ["vehicle-" + id], queryFn: () => getVehicleById(id!), enabled: !!id });
  const [v, setV] = useState<VehicleDto>({
    customer: customer ?? emptyCustomer,
    vinNo: "",
    engineNo: "",
    mileage: 0,
    note: "",
    plateNumber: "",
    makeAndModel: "",
    vehicleType: VehicleType.MOTORBIKE,
  });
  useEffect(() => {
    if (data) setV({ ...data, vinNo: typed(data.vinNo), engineNo: typed(data.engineNo), note: typed(data.note), plateNumber: typed(data.plateNumber), makeAndModel: typed(data.makeAndModel) });
  }, [data]);
  const { save, remove } = useRecord<VehicleDto>({
    what: "vehicle",
    listPath: "/vehicles",
    id,
    save: async (dto) => {
      const saved = await (id ? updateVehicle(id, dto) : createVehicle(dto));
      if (saved) onSaved?.(saved);
    },
    remove: deleteVehicle,
  });
  const set = <K extends keyof VehicleDto>(k: K, val: VehicleDto[K]) => setV((cur) => ({ ...cur, [k]: val }));
  return (
    <Shell
      title={id ? "Edit vehicle" : "New vehicle"}
      loading={!!id && isLoading}
      saving={save.isPending}
      canSave={!!v.customer?.id}
      onSave={() => save.mutate({ ...v, plateNumber: v.plateNumber.trim().toUpperCase(), makeAndModel: v.makeAndModel.trim() })}
      onDelete={id && !onSaved ? () => remove.mutate() : undefined}
    >
      <div>
        <span className="mb-1.5 block text-sm font-medium"><T>Type</T></span>
        <div className="grid grid-cols-5 gap-1.5">
          {vehiclePickerTypes.map((t) => {
            const on = v.vehicleType === t.value;
            const Icon = t.icon;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => set("vehicleType", t.value)}
                className={cn(
                  "flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors active:scale-[0.97]",
                  on ? "border-foreground bg-foreground text-background" : "bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                )}
              >
                <Icon className="size-6" />
                <T>{t.content}</T>
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid grid-cols-[1fr_1.4fr] gap-3">
        <Field label="Plate" hint="Optional">
          <Input autoFocus className={cn(inputCls, "font-mono uppercase")} placeholder="2A-1234" value={v.plateNumber} onChange={(e) => set("plateNumber", e.target.value)} />
        </Field>
        <Field label="Make and model">
          <Input className={inputCls} placeholder="Honda Dream" value={v.makeAndModel} onChange={(e) => set("makeAndModel", e.target.value)} />
        </Field>
      </div>
      <Field label="Owner">
        <div className="flex h-11 [&_button]:h-11 [&_button]:w-full [&_button]:rounded-xl [&_button]:bg-card">
          <FormSearchPaginated
            value={v.customer?.id ? v.customer : undefined}
            onChange={(c: CustomerDto) => set("customer", c)}
            getEntity={getCustomers}
            placeholder="Search customers"
            entityName="customer"
          />
        </div>
      </Field>
      <Field label="Odometer" hint="km">
        <Input
          className={cn(inputCls, "tabular-nums")}
          inputMode="numeric"
          value={v.mileage ? v.mileage.toLocaleString() : ""}
          placeholder="45,000"
          onChange={(e) => set("mileage", Number(e.target.value.replace(/[^\d]/g, "").slice(0, 8)) || 0)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="VIN" hint="Optional">
          <Input className={cn(inputCls, "font-mono uppercase")} placeholder="MH1JF5011KK123456" value={v.vinNo} onChange={(e) => set("vinNo", e.target.value)} />
        </Field>
        <Field label="Engine no." hint="Optional">
          <Input className={cn(inputCls, "font-mono uppercase")} placeholder="JF50E-1234567" value={v.engineNo} onChange={(e) => set("engineNo", e.target.value)} />
        </Field>
      </div>
      <Field label="Note" hint="Optional">
        <Textarea className="min-h-20 rounded-xl bg-card text-[15px]" value={v.note} onChange={(e) => set("note", e.target.value)} />
      </Field>
    </Shell>
  );
}
