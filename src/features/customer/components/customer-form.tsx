import { z } from "zod";
import { T, useTr } from "@/lib/i18n";
import { CustomerDto } from "../types/customer.dto";
import { useNavigate } from "@tanstack/react-router";
import { useRouter } from "@tanstack/react-router";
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

const formSchema = z.object({
  id: z.string(),
  name: z.string({ message: "Name is required" }).min(2).max(50),
  contact: z.string().max(15),
  address: z.string().max(150),
  note: z.string().max(200),
});

const defaultData: CustomerDto = {
  id: "",
  name: "",
  contact: "",
  address: "",
  note: "",
};

interface CustomerFormProps {
  handleSubmit: (values: CustomerDto) => void;
  data?: CustomerDto | undefined;
  isSheet?: boolean;
}

export function CustomerForm({
  data = defaultData,
  handleSubmit = console.log,
  isSheet,
}: CustomerFormProps) {
  const navigate = useNavigate();
  const router = useRouter();
  const tr = useTr();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: data,
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    handleSubmit(values);
    form.reset();
    if (!isSheet) {
      navigate({ to: "/customers" });
      router.invalidate();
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
                <FormLabel><T>Customer name</T></FormLabel>
                <FormControl>
                  <Input
                    className="w-[200px]"
                    placeholder={tr("Ex: John Smith")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="contact"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel><T>Phone number</T></FormLabel>
                <FormControl>
                  <Input
                    className="w-[200px]"
                    placeholder={tr("Ex: {v}", { v: "012 345 567" })}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel><T>Address</T></FormLabel>
                <FormControl>
                  <Input
                    className={isSheet ? "w-75" : "w-125"}
                    placeholder={tr("Ex: St 598, Phnom Penh")}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="note"
            render={({ field }) => (
              <FormItem className="mt-4">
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
