import { T, useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { UnitResponseDto } from "../types/unit.dto";
import { Box } from "lucide-react";
import { ProductTypeBadge } from "@/features/product/components/product-type-badge";
import { UnitQuantityBadge } from "./unit-quantity-badge";
import { convertBaseQuantityToDisplayQuantity } from "../util/convert";
import { SearchLoading } from "@/components/search-loading";
import { FilterIcon } from "@/components/filter-icon";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ProductIdentifier } from "@/features/product/components/product-identifier";
import { FetchNextPageOptions, InfiniteData, InfiniteQueryObserverResult } from "@tanstack/react-query";
import { Page } from "@/types/page";
import React from "react";
import { SearchNext } from "@/features/order-detail/components/search-group";

export function UnitSearchItem({ unit } : { unit: UnitResponseDto}) {
  const product = unit.product;

  return (
    <div className="group items-center gap-2 grid grid-cols-[auto_1fr] hover:bg-accent p-1 rounded-md cursor-pointer">
      <div className="self-stretch group-hover:bg-background p-2 border-2 border-border rounded-md h-10 aspect-square">
        { !unit.subcategoryImg ?
          <Box className="w-full h-full text-foreground" />
          :
          <FilterIcon
            className={cn([
              'w-full h-full bg-secondary'
            ])}
            src={unit.subcategoryImg}
          />
        }
      </div>
      <div className="group-hover:text-background">
        <div className="flex justify-between items-center">
          <div className="font-semibold">
            {unit.name}
            {
              product.variable && ` (${ convertBaseQuantityToDisplayQuantity(unit.toBaseUnit) }${ product.baseUnit })`
            }
          </div>
          <div className="shrink-0">
            <UnitQuantityBadge
              variable={product.variable}
              baseUnit={product.baseUnit}
              quantity={unit.quantity}
              toBaseUnit={unit.toBaseUnit}
            />
            <ProductTypeBadge 
              className='ml-2 font-semibold text-xs!'
              variable={product.variable}
            />
          </div>
        </div>
        <div className="mt-1 text-xs">{unit.product.name} <ProductIdentifier identifier={unit.product.identifier} /></div>
      </div>
    </div>
  );
}

interface UnitSearchListProps {
  className?: string;
  data?: InfiniteData<Page<UnitResponseDto>, unknown> | undefined;
  totalElements: number;
  isLoading?: boolean;
  onValueChange: (unit: UnitResponseDto) => void;
  fetchNextPage: ((options?: FetchNextPageOptions) => Promise<InfiniteQueryObserverResult<InfiniteData<Page<UnitResponseDto>, unknown>, Error>>) | undefined;
  hasNextPage: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function UnitSearchList
({ 
  className, 
  data, 
  setOpen, 
  isLoading = false,
  onValueChange, 
  totalElements, 
  fetchNextPage, 
  hasNextPage = false 
}: UnitSearchListProps) {
  const tr = useTr();
  return (
    <ScrollArea className="h-60">
      <div className="mb-1 font-semibold text-muted-foreground text-xs"><T>Search Units</T></div>
      <div className={cn([
        'space-y-2 font-body',
        className
      ])}>
        {
          totalElements === 0 &&
          <div className="place-content-center grid p-4 h-40 text-muted-foreground text-sm text-center"><T>Empty...</T></div>
        }
        {isLoading &&
          <SearchLoading />
        }
        {
          data?.pages &&
          data.pages.map((p, i) => (
            <React.Fragment key={i}>
              {p.content.map(u => (
                <div onClick={() => {
                  onValueChange(u);
                  setOpen(false);
                }} key={u.id}>
                  <UnitSearchItem unit={u} />
                </div>
              ))}
            </React.Fragment>
          ))
        }
        {(!data?.pages || !totalElements) && 
          <div className="place-content-center grid p-4 h-40 text-muted-foreground text-sm text-center"><T>Search for a unit...</T></div>
        }
      </div>
      {
        hasNextPage &&
        <SearchNext placeholder={tr('Units')} fetchNextPage={fetchNextPage} />
      }
    </ScrollArea>
  );
}
