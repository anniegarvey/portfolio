"use client";

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { styled } from "next-yak";
import { useState } from "react";
import { Button } from "@/components/Button";
import { TextInput } from "../../Field/Field";

interface HelpersFieldProps {
  id: string;
  value: string[];
  options: string[];
  onChange: (helpers: string[]) => void;
}

export function HelpersField({
  id,
  value,
  options,
  onChange,
}: HelpersFieldProps) {
  const [newHelper, setNewHelper] = useState("");

  const toggle = (helper: string, checked: boolean) =>
    onChange(checked ? [...value, helper] : value.filter((h) => h !== helper));

  const addHelper = () => {
    const name = newHelper.trim();
    if (!name) return;
    // Reuse an existing option's spelling so "coffee" doesn't duplicate "Coffee"
    const helper =
      options.find((o) => o.toLowerCase() === name.toLowerCase()) ?? name;
    if (!value.includes(helper)) onChange([...value, helper]);
    setNewHelper("");
  };

  return (
    <>
      <Label id={`${id}-label`}>What would help you start?</Label>
      <Hint id={`${id}-hint`}>
        Something in the background, like music or an audiobook, can carry you
        into a task. Plan activities that share a helper back to back, so it
        keeps going from one to the next.
      </Hint>
      <DropdownMenuPrimitive.Root modal={false}>
        <DropdownMenuPrimitive.Trigger asChild>
          <Trigger
            aria-describedby={`${id}-hint`}
            aria-labelledby={`${id}-label ${id}`}
            id={id}
            type="button"
          >
            <TriggerText $placeholder={value.length === 0}>
              {value.length > 0 ? value.join(", ") : "Choose helpers…"}
            </TriggerText>
            <ChevronDown aria-hidden size={16} style={{ opacity: 0.5 }} />
          </Trigger>
        </DropdownMenuPrimitive.Trigger>
        <DropdownMenuPrimitive.Portal>
          <Content align="start" sideOffset={4}>
            {options.map((option) => (
              <Item
                checked={value.includes(option)}
                key={option}
                onCheckedChange={(checked) => toggle(option, checked === true)}
                // Keep the menu open so several helpers can be picked in a row
                onSelect={(e) => e.preventDefault()}
              >
                <Indicator>
                  <Check size={16} />
                </Indicator>
                {option}
              </Item>
            ))}
          </Content>
        </DropdownMenuPrimitive.Portal>
      </DropdownMenuPrimitive.Root>
      <AddRow>
        <WideInput
          aria-label="Add your own helper"
          autoComplete="off"
          onChange={(e) => setNewHelper(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addHelper();
            }
          }}
          placeholder="Add your own, e.g. Podcast"
          value={newHelper}
        />
        <Button
          disabled={!newHelper.trim()}
          intent="secondary"
          onClick={addHelper}
          size="sm"
          type="button"
          variant="outline"
        >
          Add
        </Button>
      </AddRow>
    </>
  );
}

const Label = styled.span`
  font-size: var(--text-sm);
  font-weight: 500;
`;

const Hint = styled.p`
  margin: 0;
  font-size: var(--text-xs);
  color: var(--ink-muted);
`;

const Trigger = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 44px;
  padding: 6px 12px;
  border-radius: var(--radius-md);
  font-size: var(--text-md);
  text-align: left;
  background: var(--field-background);
  color: var(--ink);
  border: 1px solid var(--field-border);
  cursor: pointer;

  &:hover {
    background: light-dark(var(--color-grey-50), var(--color-grey-800));
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const TriggerText = styled.span<{ $placeholder: boolean }>`
  color: ${({ $placeholder }) =>
    $placeholder ? "var(--ink-quiet)" : "inherit"};
`;

const Content = styled(DropdownMenuPrimitive.Content)`
  min-width: var(--radix-dropdown-menu-trigger-width);
  max-height: min(320px, var(--radix-dropdown-menu-content-available-height));
  overflow-y: auto;
  padding: 5px;
  background-color: light-dark(var(--surface), var(--color-grey-800));
  border-radius: var(--radius-md);
  box-shadow: var(--elevation-md);
  border: 1px solid var(--divider);
  z-index: 50;
`;

const Item = styled(DropdownMenuPrimitive.CheckboxItem)`
  position: relative;
  display: flex;
  align-items: center;
  height: 32px;
  padding: 0 10px 0 32px;
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  color: var(--ink);
  user-select: none;
  outline: none;
  cursor: pointer;

  &[data-highlighted] {
    background-color: var(--color-primary-600);
    color: white;
  }
`;

const Indicator = styled(DropdownMenuPrimitive.ItemIndicator)`
  position: absolute;
  left: 8px;
  display: inline-flex;
  align-items: center;
`;

const AddRow = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-top: 0.25rem;
`;

const WideInput = styled(TextInput)`
  flex: 1;
  min-width: 0;
`;
