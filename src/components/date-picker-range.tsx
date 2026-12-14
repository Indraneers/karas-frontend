"use client";

import * as React from "react";
import {  format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "./ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from "@/components/ui/popover";
import { dateKm, useLang, useTr } from "@/lib/i18n";

interface DatePickerWithRangeProps extends React.HTMLAttributes<HTMLDivElement> {
  value: DateRange | undefined;
  onValueChange: (dateRange: DateRange | undefined) => void;
}

export function DatePickerWithRange({
  className, value, onValueChange
} : DatePickerWithRangeProps) {
  
  const dateRange = value;
  const tr = useTr();
  const lang = useLang((s) => s.lang);
  const opts = lang === "km" ? { locale: dateKm } : undefined;

  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-[250px] justify-start text-left font-normal",
              !dateRange && "text-muted-foreground"
            )}
          >
            <CalendarIcon />
            {dateRange?.from ? (
              dateRange.to ? (
                <>
                  {format(dateRange.from, "LLL dd, y", opts)} -{" "}
                  {format(dateRange.to, "LLL dd, y", opts)}
                </>
              ) : (
                format(dateRange.from, "LLL dd, y", opts)
              )
            ) : (
              <span>{tr("Pick a date")}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="p-0 w-auto" align="start">
          <Calendar
            autoFocus
            mode="range"
            defaultMonth={dateRange?.from}
            selected={dateRange}
            onSelect={onValueChange}
            numberOfMonths={1}
            required={false}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
