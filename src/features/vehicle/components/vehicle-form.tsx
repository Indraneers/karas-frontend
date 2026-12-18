import { z } from "zod";
import { VehicleDto } from "../types/vehicle.dto";
import { useRouter } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { FormGroup } from "@/components/form-group";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FormSearchPaginated } from "@/components/form-search-paginated";
import { CustomerDto } from "@/features/customer/types/customer.dto";
import { getCustomers } from "@/features/customer/api/customer";
import { VehicleType } from "../types/vehicle";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
} from "@/components/ui/select";
import { SelectValue } from "@radix-ui/react-select";
import { vehicleTypeList } from "../utils/vehicle";
import { VehicleIcon } from "./vehicle-icon";
import { T, useTr } from "@/lib/i18n";

const formSchema = z.object({
  id: z.string(),
  plateNumber: z.string({ message: "Plate Number is required" }).min(3).max(75),
  makeAndModel: z
    .string({ message: "Make and Model are required" })
    .min(3)
    .max(75),
  customer: z.object({
    id: z.string(),
    name: z.string(),
    note: z.string(),
    address: z.string(),
    contact: z.string(),
  }),
  mileage: z.coerce.number().int(),
  vinNo: z.string(),
  engineNo: z.string(),
  note: z.string().max(75),
  vehicleType: z.nativeEnum(VehicleType),
});

const defaultData: VehicleDto = {
  id: "",
  plateNumber: "",
  makeAndModel: "",
  customer: { id: "", name: "", note: "", address: "", contact: "" },
  mileage: 0,
  vinNo: "",
  engineNo: "",
  note: "",
  vehicleType: VehicleType.MOTORBIKE,
};

interface VehicleFormProps {
  handleSubmit: (vehicleDto: VehicleDto) => void;
  data?: VehicleDto | undefined;
  isSheet?: boolean;
  defaultCustomer?: CustomerDto;
}

export function VehicleForm({
  data = defaultData,
  defaultCustomer,
  handleSubmit,
  isSheet = false,
}: VehicleFormProps) {
  const router = useRouter();
  const navigate = useNavigate();
  const tr = useTr();

  type VehicleFormValues = z.infer<typeof formSchema>;

  const form = useForm<VehicleFormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: data as VehicleFormValues,
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    values.id = "";
    await handleSubmit(values);
    form.reset();
    if (!isSheet) {
      navigate({ to: "/vehicles", replace: true });
      router.invalidate();
    }
  }

  useEffect(() => {
    // never write into `data`: it can be the shared module-level default,
    // which leaked one customer into the next "Add vehicle"
    if (defaultCustomer) {
      form.reset({ ...data, customer: defaultCustomer } as VehicleFormValues);
    }
  }, [data, defaultCustomer, form]);

  if (isSheet) {
    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10 pb-6">
          <FormGroup title={tr("Details")} className="mb-4">
            <div className="gap-4 grid grid-cols-[1fr_2fr]">
              <FormField
                control={form.control}
                name="plateNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel><T>Plate number</T></FormLabel>
                    <FormControl>
                      <Input placeholder={tr("Ex: {v}", { v: "7XLF906" })} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="makeAndModel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel><T>Make and model</T></FormLabel>
                    <FormControl>
                      <Input placeholder={tr("Ex: {v}", { v: "Toyota Prius 2024" })} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="customer"
              render={({ field }) => (
                <FormItem className="mt-4">
                  <FormLabel><T>Customer</T></FormLabel>
                  <FormControl>
                    <div className="flex w-[300px] h-9">
                      <FormSearchPaginated
                        value={field.value}
                        onChange={field.onChange}
                        getEntity={getCustomers}
                        placeholder={tr("Search for customers")}
                        entityName="customer"
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormGroup>
          <FormGroup title={tr("Vehicle")} className="mb-4">
            <div className="gap-4 grid grid-cols-2">
              <FormField
                control={form.control}
                name="vehicleType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel><T>Vehicle type</T></FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <SelectTrigger className="w-50">
                          <SelectValue placeholder={tr("Select a vehicle type")} />
                        </SelectTrigger>
                        <SelectContent align="start">
                          <SelectGroup>
                            <SelectLabel><T>Select a vehicle type</T></SelectLabel>
                            {vehicleTypeList.map((t) => (
                              <SelectItem key={t.content} value={t.value}>
                                <div className="flex items-center gap-2">
                                  <VehicleIcon icon={t.icon} /> <T>{t.content}</T>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="mileage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel><T>Odometer (km)</T></FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={tr("Ex: {v}", { v: "45,000 km" })}
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="gap-4 grid grid-cols-2 mt-4">
              <FormField
                control={form.control}
                name="vinNo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel><T>VIN</T></FormLabel>
                    <FormControl>
                      <Input placeholder={tr("Ex: {v}", { v: "2HGFG21588H705472" })} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="engineNo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel><T>Engine no.</T></FormLabel>
                    <FormControl>
                      <Input placeholder={tr("Ex: {v}", { v: "JF50E-1234567" })} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="note"
              render={({ field }) => (
                <FormItem className="mt-4">
                  <FormLabel><T>Note</T></FormLabel>
                  <FormControl>
                    <Textarea rows={1} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormGroup>
          <Button type="submit"><T>Save</T></Button>
        </form>
      </Form>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10 pb-6">
        <FormGroup title={tr("Details")}>
          <div className="grid grid-cols-3">
            <FormField
              control={form.control}
              name="plateNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>Plate number</T></FormLabel>
                  <FormControl>
                    <Input
                      className="w-[200px]"
                      placeholder={tr("Ex: {v}", { v: "7XLF906" })}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="makeAndModel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>Make and model</T></FormLabel>
                  <FormControl>
                    <Input
                      className="w-75"
                      placeholder={tr("Ex: {v}", { v: "Toyota Prius 2024" })}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="customer"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel><T>Customer</T></FormLabel>
                <FormControl>
                  <div className="flex w-[300px] h-9">
                    <FormSearchPaginated
                      value={field.value}
                      onChange={field.onChange}
                      getEntity={getCustomers}
                      placeholder={tr("Search for customers")}
                      entityName="customer"
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormGroup>
        <FormGroup title={tr("Vehicle")}>
          <div className="grid grid-cols-3 mt-4">
            <FormField
              control={form.control}
              name="vehicleType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>Vehicle type</T></FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <SelectTrigger className="w-[300px]">
                        <SelectValue placeholder={tr("Select a vehicle type")} />
                      </SelectTrigger>
                      <SelectContent align="start">
                        <SelectGroup>
                          <SelectLabel><T>Select a vehicle type</T></SelectLabel>
                          {vehicleTypeList.map((t) => (
                            <SelectItem key={t.content} value={t.value}>
                              <div className="flex items-center gap-2">
                                <VehicleIcon icon={t.icon} /> <T>{t.content}</T>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="mileage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>Odometer (km)</T></FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      className="w-[200px]"
                      placeholder={tr("Ex: {v}", { v: "45,000 km" })}
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-3 mt-4">
            <FormField
              control={form.control}
              name="vinNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>VIN</T></FormLabel>
                  <FormControl>
                    <Input
                      className="w-[300px]"
                      placeholder={tr("Ex: {v}", { v: "2HGFG21588H705472" })}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="engineNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>Engine no.</T></FormLabel>
                  <FormControl>
                    <Input
                      className="w-[300px]"
                      placeholder={tr("Ex: {v}", { v: "JF50E-1234567" })}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="note"
            render={({ field }) => (
              <FormItem className="my-4">
                <FormLabel><T>Note</T></FormLabel>
                <FormControl>
                  <Textarea {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormGroup>
        <Button type="submit"><T>Save</T></Button>
      </form>
    </Form>
  );
}
