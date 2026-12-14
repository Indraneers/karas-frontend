import { T, useTr, trNow } from "@/lib/i18n";
import { z } from "zod";
import { ProductRequestDto } from "../types/product.dto";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { FormGroup } from "@/components/form-group";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { Switch } from "@/components/ui/switch";
import { useSubcategorySearch } from "@/features/subcategory/hooks/subcategory-search";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/file";
import { handleFormError } from "@/lib/form-error";
import { FormSearch } from "@/components/form-search";
import { ImageCropperFormField } from "@/components/ui/img-cropper";

const formSchema = z
  .object({
    id: z.string(),
    name: z.string({ error: () => trNow("Name is required") }).min(2, { error: () => trNow("Name is too short") }).max(150),
    identifier: z.string(),
    subcategoryId: z
      .string({ error: () => trNow("Subcategory is required") })
      .min(1, { error: () => trNow("Subcategory is required") }),
    unitCount: z.number(),
    variable: z.boolean({ error: () => trNow("Variable is required") }),
    baseUnit: z.string(),
    file: z
      .any()
      .refine((file) => ACCEPTED_IMAGE_TYPES.includes(file.type), {
        error: () => trNow("Only SVG and PNG files are allowed")
      })
      .optional()
  })
  .refine(
    (schema) => {
      return !(schema.variable && !schema.baseUnit);
    },
    {
      error: () => trNow("Base Unit is required if variable is true"),
      path: ["baseUnit"]
    }
  );

const defaultData: ProductRequestDto = {
  id: "",
  name: "",
  identifier: "",
  subcategoryId: "",
  unitCount: 0,
  variable: false,
  baseUnit: ""
};

interface ProductFormProps {
  handleSubmit: ({
    productDto,
    file
  }: {
    productDto: ProductRequestDto;
    file?: File;
  }) => Promise<unknown>;
  data?: ProductRequestDto | undefined;
  /** When rendered inside a sheet, skip page navigation on submit. */
  isSheet?: boolean;
  /** Existing POS icon URL to preview when editing. */
  existingImg?: string;
  /** Disable the submit button while the mutation is in flight. */
  isSubmitting?: boolean;
}

export function ProductForm({
  data = defaultData,
  handleSubmit,
  isSheet = false,
  existingImg,
  isSubmitting = false
}: ProductFormProps) {
  const navigate = useNavigate();
  const router = useRouter();
  const tr = useTr();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: data
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const { file, ...productDto } = values;
    try {
      await handleSubmit({ productDto, file });
      if (!isSheet) {
        form.reset();
        navigate({ to: "/inventory/products" });
        router.invalidate();
      }
    }
    catch (error: unknown) {
      handleFormError(error, form);
    }
  }

  useEffect(() => {
    form.reset(data);
  }, [form, data]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10 pb-6">
        <FormGroup title={tr("Details")}>
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel><T>Product name</T></FormLabel>
                <FormControl>
                  <Input
                    className={isSheet ? "w-full" : "w-[300px]"}
                    placeholder="Ex: TW ProTech F-1"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="identifier"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel><T>Product identifier</T></FormLabel>
                <FormControl>
                  <Input
                    className={isSheet ? "w-full" : "w-[200px]"}
                    placeholder="Ex: API SP SAE 5W-30"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="subcategoryId"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel><T>Select subcategory</T></FormLabel>
                <FormSearch
                  autoQuery
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={tr("Search for Subcategories")}
                  entityName={tr("subcategory")}
                  useSearch={useSubcategorySearch}
                  useId
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <ImageCropperFormField
            form={form}
            name="file"
            label={tr("Set POS Icon")}
            className="mt-6"
            initialPreviewUrl={existingImg}
          />
        </FormGroup>
        <FormGroup title={tr("Stock Information")}>
          <div className={isSheet ? "items-center gap-4 grid grid-cols-1 mt-4" : "items-center gap-8 grid grid-cols-3 mt-4"}>
            <FormField
              control={form.control}
              name="variable"
              render={({ field }) => (
                <FormItem className="flex flex-row justify-between items-center bg-surface p-4 border border-border/60 rounded-lg">
                  <div className="space-y-0.5">
                    <FormLabel><T>Variable status</T></FormLabel>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      aria-readonly
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="baseUnit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>Base unit name (required if variable status is on)</T></FormLabel>
                  <FormControl>
                    <Input placeholder="Ex: L" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormGroup>
        <Button type="submit" disabled={isSubmitting} className={isSheet ? "w-full" : undefined}>
          {tr(isSubmitting ? "Saving…" : "Submit")}
        </Button>
      </form>
    </Form>
  );
}
