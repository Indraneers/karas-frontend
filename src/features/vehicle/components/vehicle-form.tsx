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
  FormDescription,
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
          <FormGroup title="General Information" className="mb-4">
            <div className="gap-4 grid grid-cols-[1fr_2fr]">
              <FormField
                control={form.control}
                name="plateNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Plate Number</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: 7XLF906" {...field} />
                    </FormControl>
                    <FormDescription>
                      Set the Plate Number. Min. 3 Max. 75
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="makeAndModel"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Make and Model</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: Toyota Prius 2024" {...field} />
                    </FormControl>
                    <FormDescription>
                      Set the Make and Model. Min. 3 Max. 75
                    </FormDescription>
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
                  <FormLabel>Customer</FormLabel>
                  <FormControl>
                    <div className="flex w-[300px] h-9">
                      <FormSearchPaginated
                        value={field.value}
                        onChange={field.onChange}
                        getEntity={getCustomers}
                        placeholder="Search for customers"
                        entityName="customer"
                      />
                    </div>
                  </FormControl>
                  <FormDescription>
                    Search and Select for Customer
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormGroup>
          <FormGroup title="Vehicle Detail" className="mb-4">
            <div className="gap-4 grid grid-cols-2">
              <FormField
                control={form.control}
                name="vehicleType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Vehicle Type</FormLabel>
                    <FormControl>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <SelectTrigger className="w-50">
                          <SelectValue placeholder="Select a vehicle type" />
                        </SelectTrigger>
                        <SelectContent align="start">
                          <SelectGroup>
                            <SelectLabel>Select a vehicle type</SelectLabel>
                            {vehicleTypeList.map((t) => (
                              <SelectItem key={t.content} value={t.value}>
                                <div className="flex items-center gap-2">
                                  <VehicleIcon icon={t.icon} /> {t.content}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormDescription>Set Vehicle Type</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="mileage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mileage</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="Ex: 60000 miles"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>Set Mileage</FormDescription>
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
                    <FormLabel>Vin N.O</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: 2HGFG21588H705472" {...field} />
                    </FormControl>
                    <FormDescription>Set Vin Number</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="engineNo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Engine N.O</FormLabel>
                    <FormControl>
                      <Input placeholder="Ex: 2HGFG21588H705472" {...field} />
                    </FormControl>
                    <FormDescription>Set Engine Number</FormDescription>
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
                  <FormLabel>Note</FormLabel>
                  <FormControl>
                    <Textarea rows={1} {...field} />
                  </FormControl>
                  <FormDescription>Set the Vehicle Note</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormGroup>
          <Button type="submit">Submit</Button>
        </form>
      </Form>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10 pb-6">
        <FormGroup title="General Information">
          <div className="grid grid-cols-3">
            <FormField
              control={form.control}
              name="plateNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Plate Number</FormLabel>
                  <FormControl>
                    <Input
                      className="w-[200px]"
                      placeholder="Ex: 7XLF906"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Set the Plate Number. Min. 3 Max. 75
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="makeAndModel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Make and Model</FormLabel>
                  <FormControl>
                    <Input
                      className="w-75"
                      placeholder="Ex: Toyota Prius 2024"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Set the Make and Model. Min. 3 Max. 75
                  </FormDescription>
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
                <FormLabel>Customer</FormLabel>
                <FormControl>
                  <div className="flex w-[300px] h-9">
                    <FormSearchPaginated
                      value={field.value}
                      onChange={field.onChange}
                      getEntity={getCustomers}
                      placeholder="Search for customers"
                      entityName="customer"
                    />
                  </div>
                </FormControl>
                <FormDescription>
                  Search and Select for Customer
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormGroup>
        <FormGroup title="Vehicle Detail">
          <div className="grid grid-cols-3 mt-4">
            <FormField
              control={form.control}
              name="vehicleType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>VeicleType</FormLabel>
                  <FormControl>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <SelectTrigger className="w-[300px]">
                        <SelectValue placeholder="Select a vehicle type" />
                      </SelectTrigger>
                      <SelectContent align="start">
                        <SelectGroup>
                          <SelectLabel>Select a vehicle type</SelectLabel>
                          {vehicleTypeList.map((t) => (
                            <SelectItem key={t.content} value={t.value}>
                              <div className="flex items-center gap-2">
                                <VehicleIcon icon={t.icon} /> {t.content}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormDescription>Set Vehicle Type</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="mileage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mileage</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      className="w-[200px]"
                      placeholder="Ex: 60000 miles"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Set Mileage</FormDescription>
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
                  <FormLabel>Vin N.O</FormLabel>
                  <FormControl>
                    <Input
                      className="w-[300px]"
                      placeholder="Ex: 2HGFG21588H705472"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Set Vin Number</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="engineNo"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Engine N.O</FormLabel>
                  <FormControl>
                    <Input
                      className="w-[300px]"
                      placeholder="Ex: 2HGFG21588H705472"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>Set Engine Number</FormDescription>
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
                <FormLabel>Note</FormLabel>
                <FormControl>
                  <Textarea {...field} />
                </FormControl>
                <FormDescription>Set the Vehicle Note</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormGroup>
        <Button type="submit">Submit</Button>
      </form>
    </Form>
  );
}
