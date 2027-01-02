"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { Plus, Minus } from "lucide-react";
import type { ReactNode } from "react";

export const Accordion = AccordionPrimitive.Root;

export function AccordionItem({
  value,
  title,
  children,
}: {
  value: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <AccordionPrimitive.Item value={value} className="border-b border-line">
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger className="group flex w-full items-center justify-between gap-4 py-6 text-left text-[17px] font-semibold hover:text-forest sm:text-lg">
          {title}
          <Plus
            className="size-5 shrink-0 text-forest group-data-[state=open]:hidden"
            aria-hidden
          />
          <Minus
            className="hidden size-5 shrink-0 text-forest group-data-[state=open]:block"
            aria-hidden
          />
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
      <AccordionPrimitive.Content data-slot="accordion-content" className="overflow-hidden">
        <div className="pb-6 leading-relaxed text-muted sm:pr-12">{children}</div>
      </AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}
