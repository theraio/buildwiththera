"use client";

import { useState } from "react";
import { ChevronDownIcon, PlusIcon } from "~/components/icons";
import {
  ComboboxCore,
  comboboxTriggerVariants,
} from "~/components/ui/combobox";
import { ConditionalContainer } from "~/components/ui/conditional-container";
import { cn } from "~/utils/cn";
import { TAG_CHIP_CLASS } from "./constants";
import type { TagsSelectProps } from "./types";

function TagsSelect({
  value,
  onValueChange,
  options = [],
  placeholder = "Empty",
  searchPlaceholder = "Search or create…",
  itemName = "tag",
  max,
  maxLength,
  disabled = false,
  className,
  id,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
}: TagsSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const query = search.trim();
  const tags = [...new Set([...value, ...options])].sort((a, b) =>
    a.localeCompare(b),
  );
  const isFull = max !== undefined && value.length >= max;
  const canCreate =
    query.length > 0 &&
    !isFull &&
    (maxLength === undefined || query.length <= maxLength) &&
    !tags.some((tag) => tag.toLowerCase() === query.toLowerCase());

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setSearch("");
  }

  function handleToggle(tag: string) {
    if (value.includes(tag)) {
      onValueChange(value.filter((chosen) => chosen !== tag));
    } else if (!isFull) {
      onValueChange([...value, tag]);
    }
  }

  function handleCreate() {
    onValueChange([...value, query]);
    setSearch("");
  }

  return (
    <ComboboxCore open={open} onOpenChange={handleOpenChange}>
      <ComboboxCore.Trigger
        type="button"
        role="combobox"
        id={id}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        aria-expanded={open}
        disabled={disabled}
        className={cn(
          comboboxTriggerVariants({ disabled }),
          "h-auto min-h-11 flex-wrap justify-start",
          className,
        )}
      >
        <ConditionalContainer conditional={value.length === 0}>
          <span className="text-muted-foreground">{placeholder}</span>
        </ConditionalContainer>
        {value.map((tag) => (
          <span key={tag} className={TAG_CHIP_CLASS} title={tag}>
            {tag}
          </span>
        ))}
        <ChevronDownIcon className="ml-auto size-4 shrink-0 text-muted-foreground" />
      </ComboboxCore.Trigger>
      <ComboboxCore.Content className="min-w-64">
        <ComboboxCore.Command>
          <ComboboxCore.Input
            value={search}
            onValueChange={setSearch}
            placeholder={searchPlaceholder}
            maxLength={maxLength}
            className="placeholder:text-muted-foreground"
          />
          <ComboboxCore.List>
            <ComboboxCore.Empty>No {itemName}s yet.</ComboboxCore.Empty>
            {tags.map((tag) => {
              const isChosen = value.includes(tag);

              return (
                <ComboboxCore.Item
                  key={tag}
                  value={tag}
                  data-checked={isChosen}
                  disabled={isFull && !isChosen}
                  onSelect={handleToggle}
                >
                  <ComboboxCore.ItemIndicator
                    className={isChosen ? "opacity-100" : "opacity-0"}
                  />
                  <span className="truncate">{tag}</span>
                </ComboboxCore.Item>
              );
            })}
            <ConditionalContainer conditional={canCreate}>
              <ComboboxCore.Item
                value={`create ${query}`}
                forceMount
                onSelect={handleCreate}
              >
                <PlusIcon className="size-4 shrink-0" />
                <span className="truncate">
                  Create {itemName} “{query}”
                </span>
              </ComboboxCore.Item>
            </ConditionalContainer>
          </ComboboxCore.List>
        </ComboboxCore.Command>
      </ComboboxCore.Content>
    </ComboboxCore>
  );
}

export default TagsSelect;
