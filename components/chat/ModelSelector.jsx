"use client";

import { ChevronUpIcon, SparklesIcon } from "lucide-react";
import { AVAILABLE_MODELS } from "@/lib/models";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ModelSelector({ value, onChange, disabled }) {
  const activeModel =
    AVAILABLE_MODELS.find((model) => model.id === value) || AVAILABLE_MODELS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label="Pilih model AI"
          className="h-8 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <SparklesIcon data-icon="inline-start" />
          <span className="max-w-28 truncate sm:max-w-44">
            {activeModel.label}
          </span>
          <ChevronUpIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="top" align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Pilih Model</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {AVAILABLE_MODELS.map((model) => (
            <DropdownMenuRadioItem key={model.id} value={model.id}>
              <div className="flex flex-col">
                <span className="font-medium">{model.label}</span>
                <span className="text-xs text-muted-foreground">
                  {model.provider}
                </span>
              </div>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
