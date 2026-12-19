import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Car, ChevronRight, Ellipsis, Plus, Search, User, UserPlus, X } from "lucide-react";
import { GlassTray } from "@/components/glass-tray";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { usePosStore } from "@/features/pos/store/pos";
import { createVehicle, getVehicles, getVehiclesByCustomerId } from "@/features/vehicle/api/vehicle";
import { createCustomer, getCustomers } from "@/features/customer/api/customer";
import { VehicleType } from "@/features/vehicle/types/vehicle";
import { VehicleDto } from "@/features/vehicle/types/vehicle.dto";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { getVehicleIcon } from "@/features/vehicle/utils/vehicle";
import { useInfiniteSearch } from "@/hooks/use-infinite-search";
import MotorbikeIcon from "@/features/vehicle/assets/motorbike.svg?react";
import TuktukIcon from "@/features/vehicle/assets/tuktuk.svg?react";
import CarIcon from "@/features/vehicle/assets/car.svg?react";
import TruckIcon from "@/features/vehicle/assets/truck.svg?react";
import { toastError } from "@/lib/toast";
import { findOrCreateWalkIn, findOrCreateWalkInCustomer, isSharedWalkInVehicle } from "@/features/pos/utils/walk-in";
import { cn } from "@/lib/utils";
import { T, trNow, useTr } from "@/lib/i18n";

export type ContactStep = "who" | "vehicles" | "newCustomer" | "newVehicle";

const TYPES: { value: VehicleType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: VehicleType.PASSENGER_CAR, label: "Car", icon: CarIcon },
  { value: VehicleType.MOTORBIKE, label: "Motorcycle", icon: MotorbikeIcon },
  { value: VehicleType.TUK_TUK, label: "Tuk-tuk", icon: TuktukIcon },
  { value: VehicleType.COMMERCIAL_VEHICLE, label: "Truck", icon: TruckIcon },
  { value: VehicleType.OTHER, label: "Other", icon: Ellipsis },
];

const shown = (s?: string) => (s && s.trim() && s !== "-" ? s : null);
/** "2a 1234" and "2A-1234" are the same plate. */
const samePlate = (a: string | undefined, b: string) =>
  !!a && a.replace(/[^0-9A-Z]/gi, "").toUpperCase() === b.replace(/[^0-9A-Z]/gi, "").toUpperCase();
const walkInApi = { getCustomers, createCustomer, getVehiclesByCustomerId, createVehicle };

/**
 * Doop "Trays · customer → vehicle": one glass tray, four steps. A sale is
 * only ever attached to one vehicle (and its owner), so nothing is attached
 * until a vehicle is chosen or created.
 */
export function ContactTray({
  open,
  onOpenChange,
  initialStep = "who",
  onAttached,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialStep?: ContactStep;
  /** Someone was attached (before the tray closes). */
  onAttached?: () => void;
}) {
  const { setVehicleAndCustomer, setMileage } = usePosStore();
  const [step, setStep] = useState<ContactStep>(initialStep);
  const [owner, setOwner] = useState<CustomerDto | null>(null);
  const [trail, setTrail] = useState<ContactStep[]>([]);
  const tr = useTr();

  useEffect(() => {
    if (open) {
      setStep(initialStep);
      setOwner(null);
      setTrail([]);
    }
  }, [open, initialStep]);

  function go(next: ContactStep) {
    setTrail((t) => [...t, step]);
    setStep(next);
  }
  function back() {
    setTrail((t) => {
      const prev = t[t.length - 1];
      if (prev) setStep(prev);
      if (prev === "who") setOwner(null);
      return t.slice(0, -1);
    });
  }

  function attach(v: VehicleDto, km?: number) {
    setVehicleAndCustomer(v);
    if (km) setMileage(km);
    onAttached?.();
    onOpenChange(false);
  }

  const qc = useQueryClient();
  const walkIn = useMutation({
    mutationFn: () => findOrCreateWalkIn(walkInApi),
    onSuccess: (v) => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      attach(v);
    },
    onError: (e: Error) => toastError(e.message),
  });

  const titles: Record<ContactStep, string> = {
    who: tr("Who's this for?"),
    vehicles: tr("Which vehicle?"),
    newCustomer: tr("New customer"),
    newVehicle: tr("New vehicle"),
  };
  const kicker =
    step === "who" ? tr("Customer") : owner ? [owner.name, shown(owner.contact)].filter(Boolean).join(" · ") : tr("Walk-in");

  return (
    <GlassTray
      open={open}
      onOpenChange={onOpenChange}
      kicker={kicker}
      title={titles[step]}
      onBack={trail.length ? back : undefined}
      stepKey={step}
    >
      {step === "who" && (
        <WhoStep
          onWalkIn={() => !walkIn.isPending && walkIn.mutate()}
          walkInPending={walkIn.isPending}
          onVehicle={(v) => attach(v)}
          onCustomer={(c) => {
            setOwner(c);
            go("vehicles");
          }}
          onNewCustomer={() => go("newCustomer")}
          onNewVehicle={() => {
            setOwner(null);
            go("newVehicle");
          }}
        />
      )}
      {step === "vehicles" && owner && (
        <VehiclesStep owner={owner} onPick={(v) => attach({ ...v, customer: owner })} onAdd={() => go("newVehicle")} />
      )}
      {step === "newCustomer" && (
        <NewCustomerStep
          onCreated={(c) => {
            setOwner(c);
            go("newVehicle");
          }}
        />
      )}
      {step === "newVehicle" && <NewVehicleStep owner={owner} onSaved={attach} />}
    </GlassTray>
  );
}

/* ── Step 1: search ─────────────────────────────────────────────── */

function WhoStep({
  onWalkIn,
  walkInPending,
  onVehicle,
  onCustomer,
  onNewCustomer,
  onNewVehicle,
}: {
  onWalkIn: () => void;
  walkInPending: boolean;
  onVehicle: (v: VehicleDto) => void;
  onCustomer: (c: CustomerDto) => void;
  onNewCustomer: () => void;
  onNewVehicle: () => void;
}) {
  const [text, setText] = useState("");
  const tr = useTr();
  const vq = useInfiniteSearch({ getEntity: getVehicles, key: ["vehicles"] });
  const cq = useInfiniteSearch({ getEntity: getCustomers, key: ["customers"] });
  const typing = text.trim() !== "";
  const vehicles = typing ? vq.data?.pages.flatMap((p) => p.content).slice(0, 8) ?? [] : [];
  const customers = typing ? cq.data?.pages.flatMap((p) => p.content).slice(0, 8) ?? [] : [];
  const loading = typing && (vq.isLoading || cq.isLoading);

  return (
    <>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" strokeWidth={1.8} />
        <Input
          autoFocus
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            vq.setQ(e.target.value);
            cq.setQ(e.target.value);
          }}
          placeholder={tr("Name, phone or plate")}
          className="h-12 rounded-2xl border-transparent bg-foreground/[0.05] pl-11 pr-10 text-[15px]"
        />
        {typing && (
          <button
            type="button"
            aria-label={tr("Clear")}
            onClick={() => {
              setText("");
              vq.setQ("");
              cq.setQ("");
            }}
            className="absolute right-3 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-foreground/5"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {loading && (
        <Skeleton className="-mt-1 h-28 rounded-2xl" />
      )}

      {!loading && (vehicles.length > 0 || customers.length > 0) && (
        <div className="-mt-1 max-h-[300px] divide-y divide-border overflow-y-auto rounded-2xl bg-card/85 ring-1 ring-border">
          {vehicles.map((v) => (
            <Row
              key={"v" + v.id}
              onClick={() => onVehicle(v)}
              icon={<span className="[&_svg]:size-5">{getVehicleIcon(v.vehicleType)}</span>}
              title={isSharedWalkInVehicle(v) ? tr("Walk-in") : <span className="font-mono">{shown(v.plateNumber) ?? tr("No plate")}</span>}
              meta={[shown(v.makeAndModel), v.customer?.name].filter(Boolean).join(" · ")}
            />
          ))}
          {customers.map((c) => (
            <Row
              key={"c" + c.id}
              onClick={() => onCustomer(c)}
              icon={<Initials name={c.name} />}
              title={c.name}
              meta={shown(c.contact) ?? tr("No phone")}
            />
          ))}
        </div>
      )}

      {typing && !loading && vehicles.length === 0 && customers.length === 0 && (
        <p className="-mt-1 text-center text-sm text-muted-foreground">{tr("Nothing matches “{q}”.", { q: text.trim() })}</p>
      )}

      {/* three ways in, same shape, each its own colour so staff learn them by sight */}
      <div className="flex flex-col gap-2">
        <Choice
          tone="bg-amber-400/15 text-amber-950 ring-amber-500/30 hover:bg-amber-400/25 dark:text-amber-50 [&_[data-icon]]:bg-amber-400 [&_[data-icon]]:text-[#121211]"
          icon={<UserPlus className="size-[18px]" strokeWidth={1.8} />}
          title={tr("New customer")}
          meta={tr("Name and phone, then their vehicle")}
          onClick={onNewCustomer}
        />
        <Choice
          tone="bg-sky-400/15 text-sky-950 ring-sky-500/30 hover:bg-sky-400/25 dark:text-sky-50 [&_[data-icon]]:bg-sky-400 [&_[data-icon]]:text-[#0b1a24]"
          icon={<Car className="size-[18px]" strokeWidth={1.8} />}
          title={tr("Walk-in with vehicle")}
          meta={tr("No name, just the plate")}
          onClick={onNewVehicle}
        />
        <Choice
          tone="bg-emerald-400/15 text-emerald-950 ring-emerald-500/30 hover:bg-emerald-400/25 dark:text-emerald-50 [&_[data-icon]]:bg-emerald-400 [&_[data-icon]]:text-[#0b1f17]"
          icon={<User className="size-[18px]" strokeWidth={1.8} />}
          title={tr("Walk-in, no vehicle")}
          meta={tr("Counter sale, no name")}
          onClick={onWalkIn}
          disabled={walkInPending}
        />
      </div>
    </>
  );
}

function Choice({ tone, icon, title, meta, onClick, disabled }: {
  tone: string; icon: React.ReactNode; title: string; meta: string; onClick: () => void; disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn("flex h-16 min-w-0 items-center gap-3 rounded-2xl px-3 text-left ring-1 transition active:scale-[0.99] disabled:opacity-60", tone)}
    >
      <span data-icon className="grid size-10 shrink-0 place-items-center rounded-xl">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold leading-tight">{title}</span>
        <span className="truncate text-[13px] opacity-75">{meta}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 opacity-60" />
    </button>
  );
}

/* ── Step 2: the owner's vehicles ────────────────────────────────── */

function VehiclesStep({ owner, onPick, onAdd }: { owner: CustomerDto; onPick: (v: VehicleDto) => void; onAdd: () => void }) {
  const q = useQuery({
    queryKey: ["customer-vehicles", owner.id],
    queryFn: () => getVehiclesByCustomerId(owner.id!),
  });
  const tr = useTr();
  return (
    <>
      {q.isLoading && <Skeleton className="h-16 rounded-2xl" />}
      {(q.data ?? []).length > 0 && (
        <div className="max-h-[300px] divide-y divide-border overflow-y-auto rounded-2xl bg-card/85 ring-1 ring-border">
          {(q.data ?? []).map((v) => (
            <Row
              key={v.id}
              onClick={() => onPick(v)}
              icon={<span className="[&_svg]:size-5">{getVehicleIcon(v.vehicleType)}</span>}
              title={isSharedWalkInVehicle(v) ? tr("Walk-in") : <span className="font-mono">{shown(v.plateNumber) ?? tr("No plate")}</span>}
              meta={[shown(v.makeAndModel), v.mileage ? `${v.mileage.toLocaleString()} km` : null].filter(Boolean).join(" · ") || "—"}
            />
          ))}
        </div>
      )}
      {q.data && q.data.length === 0 && <p className="text-sm text-muted-foreground"><T>No vehicles yet.</T></p>}
      <AddRow onClick={onAdd} title={tr("Add a vehicle")} meta={tr("Car, motorcycle, tuk-tuk…")} />
    </>
  );
}

/* ── New customer ────────────────────────────────────────────────── */

function NewCustomerStep({ onCreated }: { onCreated: (c: CustomerDto) => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const tr = useTr();
  const save = useMutation({
    mutationFn: () => createCustomer({ id: "", name: name.trim(), contact: phone.trim(), note: "", address: "" }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      onCreated(c);
    },
    onError: (e: Error) =>
      toastError(/unique|duplicate|exists/i.test(e.message) ? trNow("Someone with that name already exists. Search for them, or add a surname.") : e.message),
  });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) save.mutate();
      }}
    >
      <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={tr("Name")} className="h-12 rounded-2xl border-transparent bg-foreground/[0.05] text-[15px]" />
      <Input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder={tr("Phone (optional)")} className="h-12 rounded-2xl border-transparent bg-foreground/[0.05] text-[15px]" />
      <Button type="submit" disabled={!name.trim() || save.isPending} className="mt-2 h-14 rounded-full text-base font-semibold">
        <T>Next: their vehicle</T>
      </Button>
    </form>
  );
}

/* ── New vehicle ─────────────────────────────────────────────────── */

function NewVehicleStep({ owner, onSaved }: { owner: CustomerDto | null; onSaved: (v: VehicleDto, km?: number) => void }) {
  const qc = useQueryClient();
  const [type, setType] = useState<VehicleType>(VehicleType.MOTORBIKE);
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("");
  const [km, setKm] = useState("");
  const [addOwner, setAddOwner] = useState(false);
  const [ownerName, setOwnerName] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const tr = useTr();
  const kmNum = km ? Number(km.replace(/[^\d]/g, "")) : 0;

  // remembered so a retry after a failed vehicle save doesn't create the owner twice
  const [createdOwner, setCreatedOwner] = useState<CustomerDto | null>(null);
  async function resolveOwner(): Promise<CustomerDto> {
    if (owner) return owner;
    if (addOwner && ownerName.trim()) {
      if (createdOwner && createdOwner.name === ownerName.trim()) return createdOwner;
      const c = await createCustomer({ id: "", name: ownerName.trim(), contact: ownerPhone.trim(), note: "", address: "" });
      setCreatedOwner(c);
      return c;
    }
    return findOrCreateWalkInCustomer(walkInApi);
  }

  const plateText = plate.trim().toUpperCase();
  const save = useMutation({
    mutationFn: async (): Promise<VehicleDto> => {
      // a plate seen before is that vehicle again: attach it, don't make a twin
      if (plateText) {
        const found = await getVehicles({ q: plateText, page: 0 });
        const same = found.content.find((v) => samePlate(v.plateNumber, plateText));
        if (same) return same;
      }
      // nothing typed and nobody named: a plain walk-in, never an empty "No plate" vehicle
      if (!plateText && !model.trim() && !(addOwner && ownerName.trim()) && !owner) {
        return findOrCreateWalkIn(walkInApi);
      }
      return createVehicle({
        id: "",
        customer: await resolveOwner(),
        plateNumber: plateText,
        makeAndModel: model.trim() || "-",
        vehicleType: type,
        mileage: kmNum,
        vinNo: "",
        engineNo: "",
        note: "",
      });
    },
    onSuccess: (v) => {
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["customer-vehicles"] });
      onSaved(v, isSharedWalkInVehicle(v) ? undefined : kmNum || undefined);
    },
    onError: (e: Error) =>
      toastError(
        /plate/i.test(e.message)
          ? trNow("That plate is already saved. Go back and search for it.")
          : /unique|duplicate|exists/i.test(e.message)
            ? trNow("Someone with that name already exists. Go back and search for them.")
            : e.message
      ),
  });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={tr("Vehicle type")}>
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={type === t.value}
            onClick={() => setType(t.value)}
            className={cn(
              "flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl text-xs font-medium transition-all active:scale-95",
              type === t.value ? "bg-foreground text-background" : "bg-card/80 ring-1 ring-border hover:bg-card"
            )}
          >
            <t.icon className="size-6" />
            {tr(t.label)}
          </button>
        ))}
      </div>
      <Input
        autoFocus
        value={plate}
        onChange={(e) => setPlate(e.target.value.toUpperCase())}
        placeholder={tr("Plate · partial is fine")}
        className="h-14 rounded-2xl border-transparent bg-foreground/[0.05] text-center font-mono text-xl font-semibold tracking-wider placeholder:font-sans placeholder:text-[15px] placeholder:font-normal placeholder:tracking-normal"
      />
      <div className="grid grid-cols-[1fr_130px] gap-2">
        <Input value={model} onChange={(e) => setModel(e.target.value)} placeholder={tr("Make & model")} className="h-12 rounded-2xl border-transparent bg-foreground/[0.05] text-[15px]" />
        <div className="relative">
          <Input
            value={km}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/[^\d]/g, ""));
              setKm(n ? n.toLocaleString() : "");
            }}
            inputMode="numeric"
            placeholder={tr("Odometer")}
            className="h-12 rounded-2xl border-transparent bg-foreground/[0.05] pr-10 text-[15px] tabular-nums"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">km</span>
        </div>
      </div>
      {!owner &&
        (addOwner ? (
          <div className="grid grid-cols-2 gap-2">
            <Input autoFocus value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder={tr("Owner name")} className="h-12 rounded-2xl border-transparent bg-foreground/[0.05] text-[15px]" />
            <Input value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} inputMode="tel" placeholder={tr("Phone")} className="h-12 rounded-2xl border-transparent bg-foreground/[0.05] text-[15px]" />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddOwner(true)}
            className="flex h-12 items-center justify-between rounded-2xl border border-dashed border-foreground/20 px-4 text-sm hover:bg-foreground/[0.03]"
          >
            <span className="text-muted-foreground"><T>Owner · Walk-in</T></span>
            <span className="inline-flex items-center gap-1 font-medium">
              <Plus className="size-3.5" /> <T>Add owner</T>
            </span>
          </button>
        ))}
      <Button type="submit" disabled={save.isPending} className="mt-2 h-14 rounded-full text-base font-semibold">
        <T>{save.isPending ? "Saving…" : "Save and attach"}</T>
      </Button>
    </form>
  );
}

/* ── Rows ────────────────────────────────────────────────────────── */

function Row({ onClick, icon, title, meta }: { onClick: () => void; icon: React.ReactNode; title: React.ReactNode; meta: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex h-14 w-full items-center gap-3 px-3 text-left transition-colors hover:bg-foreground/[0.04] active:bg-foreground/[0.07]">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary [&_svg]:!size-[18px]">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold leading-tight">{title}</span>
        <span className="truncate text-xs text-muted-foreground">{meta}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground/70" />
    </button>
  );
}

function AddRow({ onClick, title, meta }: { onClick: () => void; title: string; meta: string }) {
  return (
    <button type="button" onClick={onClick} className="-mx-2 flex items-center gap-3 rounded-xl p-2 text-left hover:bg-foreground/[0.04]">
      <span className="grid size-9 shrink-0 place-items-center rounded-full border border-dashed border-foreground/30">
        <Plus className="size-4" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-semibold leading-tight">{title}</span>
        <span className="text-xs text-muted-foreground">{meta}</span>
      </span>
    </button>
  );
}

function Initials({ name }: { name: string }) {
  const s = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span className="grid size-9 place-items-center rounded-lg bg-foreground text-xs font-semibold text-background">{s || "?"}</span>;
}
