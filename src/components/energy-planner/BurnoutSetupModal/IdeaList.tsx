"use client";

import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Plus, X } from "lucide-react";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";

interface IdeaListProps {
  /** Names the list, its add field and its remove buttons */
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  emptyText?: string;
}

/** An editable list of short text items: remove any, type to add more. */
export function IdeaList({
  label,
  items,
  onChange,
  placeholder,
  emptyText,
}: IdeaListProps) {
  const [text, setText] = useState("");
  const inputId = useId();

  const add = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (!items.includes(trimmed)) onChange([...items, trimmed]);
    setText("");
  };

  return (
    <Root>
      {items.length > 0 ? (
        <Items aria-label={label}>
          {items.map((item) => (
            <Item key={item}>
              <ItemText>{item}</ItemText>
              <RemoveButton
                aria-label={`Remove ${item}`}
                onClick={() => onChange(items.filter((i) => i !== item))}
                type="button"
              >
                <X aria-hidden size={14} />
              </RemoveButton>
            </Item>
          ))}
        </Items>
      ) : (
        emptyText && <Empty>{emptyText}</Empty>
      )}
      <AddRow
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <VisuallyHidden asChild>
          <label htmlFor={inputId}>Add to {label.toLowerCase()}</label>
        </VisuallyHidden>
        <AddInput
          id={inputId}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          value={text}
        />
        <Button
          aria-label={`Add to ${label.toLowerCase()}`}
          disabled={!text.trim()}
          intent="secondary"
          size="icon"
          type="submit"
          variant="outline"
        >
          <Plus size={16} />
        </Button>
      </AddRow>
    </Root>
  );
}

const Root = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const Items = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const Item = styled.li`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 4px 4px 12px;
  border-radius: 8px;
  background-color: light-dark(var(--surface), var(--color-grey-800));
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-700));
  font-size: 0.9rem;
  color: light-dark(var(--color-grey-800), var(--color-grey-100));
`;

const ItemText = styled.span`
  flex: 1;
  line-height: 1.35;
  overflow-wrap: anywhere;
`;

const RemoveButton = styled.button`
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 6px;
  background: none;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
  cursor: pointer;

  &:hover {
    background-color: light-dark(var(--color-grey-100), var(--color-grey-700));
    color: light-dark(var(--color-grey-800), var(--color-grey-100));
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 1px;
  }
`;

const Empty = styled.p`
  margin: 0;
  font-size: 0.85rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const AddRow = styled.form`
  display: flex;
  gap: 8px;
`;

const AddInput = styled.input`
  flex: 1;
  min-width: 0;
  padding: 8px 12px;
  min-height: 40px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  border-radius: 8px;
  font-size: 0.9rem;
  font-family: inherit;
  background-color: light-dark(var(--surface), var(--color-grey-900));
  color: light-dark(var(--color-grey-900), var(--color-grey-100));

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 1px;
  }
`;
