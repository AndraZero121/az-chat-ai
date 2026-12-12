"use client";

import { ChevronUpIcon, SparklesIcon } from "lucide-react";
import { getDictionary } from "@/lib/i18n";
import { AVAILABLE_MODELS } from "@/lib/models";
import { useLocaleStore } from "@/stores/useLocaleStore";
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
  const locale = useLocaleStore((state) => state.locale);
  const t = getDictionary(locale);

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
          aria-label={t.chooseModel}
          className="h-8 rounded-full px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <SparklesIcon data-icon="inline-start" />
          <span className="max-w-24 truncate sm:max-w-36">
            {activeModel.label}
          </span>
          <ChevronUpIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side="top" align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t.chooseModel}</DropdownMenuLabel>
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
