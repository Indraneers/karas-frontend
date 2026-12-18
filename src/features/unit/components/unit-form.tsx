import { T, useTr, trNow } from "@/lib/i18n";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { FormGroup } from "@/components/form-group";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PrefixedCurrencyInput } from "@/components/prefixed-currency-input";
import { useEffect, useState } from "react";
import { convertBaseQuantityToDisplayQuantity, convertQuantityToBaseQuantity, convertUnitFormToUnitDto } from "../util/convert";
import { UnitRequestDto } from "../types/unit.dto";
import { ProductResponseDto } from "@/features/product/types/product.dto";
import { ProductDetailedSearch } from "@/features/product/components/product-detailed-search";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/file";
import { ImageCropperFormField } from "@/components/ui/img-cropper";

/** The sheet puts its Save button in a footer outside the form; it submits by this id. */
export const UNIT_FORM_ID = "unit-form";

export interface UnitForm {
  id: string;
  name: string;
  quantity: number;
  price: number;
  productId: string;
  toBaseUnit: number;
}

const formSchema = z.object({
  id: z.string(),
  name: z.string({ error: () => trNow('Name is required') }).min(2, { error: () => trNow('Name is too short') }).max(50),
  price: z.number(),
  productId: z.string({ error: () => trNow('Product is required') }).min(1, { error: () => trNow('Product is required') }),
  quantity: z.number(),
  toBaseUnit: z.number(),
  file: z.any()
    .refine(file => !file || ACCEPTED_IMAGE_TYPES.includes(file.type), {
      error: () => trNow("Use a PNG, JPG, WebP or SVG picture")
    })
    .optional()
});

const defaultData: UnitForm = {
  id: '',
  name: '',
  price: 0,
  quantity: 0,
  productId: '',
  toBaseUnit: 1000
};

interface UnitFormProps {
  handleSubmit: ({ unitDto, file } : { unitDto: UnitRequestDto, file?: File }) => void;
  data?: UnitForm | undefined;
  /** When rendered inside a sheet, skip page navigation on submit. */
  isSheet?: boolean;
  /** Existing POS icon URL to preview when editing. */
  existingImg?: string;
  /** Disable the submit button while the mutation is in flight. */
  isSubmitting?: boolean;
}

export function UnitForm({
  data = defaultData,
  handleSubmit = console.log,
  isSheet = false,
  existingImg,
  isSubmitting = false
}: UnitFormProps) {
  const navigate = useNavigate();
  const router = useRouter();
  const tr = useTr();

  const [product, setProduct] = useState<ProductResponseDto>({
    variable: false,
    id: '',
    name: '',
    identifier: '',
    subcategory: {
      id: '',
      name: '',
      categoryId: '',
      color: ''
    },
    unitCount: 0,
    baseUnit: ''
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: data
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const { file, ...unit } = values;
    const unitDto = convertUnitFormToUnitDto(unit, product.variable);
    handleSubmit({ unitDto, file });
    if (!isSheet) {
      form.reset();
      navigate({ to: '/inventory/units', replace: true });
      router.invalidate();
    }
  }

  useEffect(() => {
    form.reset(data);
  }, [data, form]);

  return (
    <Form {...form}>
      <form id={UNIT_FORM_ID} onSubmit={form.handleSubmit(onSubmit)} className={isSheet ? "space-y-8" : "space-y-10 pb-6"}>
        <FormGroup title={tr("Details")}>
          <div className={isSheet ? 'grid grid-cols-1' : 'gap-8 grid grid-cols-3'}>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel><T>Unit name</T></FormLabel>
                  <FormControl>
                    <Input placeholder={tr("Ex: Bottle, Drum, Box, etc")} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="productId"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel><T>Select product</T></FormLabel>
                <ProductDetailedSearch
                  value={field.value}
                  onChange={field.onChange}
                  onEntityChange={setProduct}
                  placeholder={tr('Search for products')}
                  entityName={tr('product')}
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
            compact={isSheet}
          />
        </FormGroup>
        <FormGroup title={tr("Price and size")}>
          <div className={isSheet ? 'items-center gap-4 grid grid-cols-2' : 'items-center gap-8 grid grid-cols-3'}>
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {
                      product.variable  &&
                      tr("Price ($ / {unit})", { unit: product.baseUnit })
                    }
                    {
                      !product.variable &&
                      tr("Price ($)")
                    }
                  </FormLabel>
                  <FormControl>
                    <PrefixedCurrencyInput
                      className="w-full h-10"
                      defaultValue={field.value}
                      disableGroupSeparators
                      onValueChange={(value) => {
                        field.onChange(value); 
                      }}  
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="toBaseUnit"
              render={({ field }) => {
                return (
                  <FormItem className="w-full">
                    <FormLabel><T>To Base Unit</T> { product.baseUnit && `(${ product.baseUnit })` }</FormLabel>
                    <FormControl>
                      <Input
                        {...field} 
                        type="number" 
                        value={convertBaseQuantityToDisplayQuantity(field.value)}
                        onChange={event => field.onChange(convertQuantityToBaseQuantity(1000, +event.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                );
              }}
            />
          </div>
        </FormGroup>
        {!isSheet && (
          <Button type="submit" disabled={isSubmitting}>
            {tr(isSubmitting ? 'Saving…' : 'Save')}
          </Button>
        )}
      </form>
    </Form>
  );
}