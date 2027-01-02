"use client";

import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";
import { TextInput } from "../../Field/Field";

export interface ResidentNameFormProps {
  label: string;
  submitLabel: string;
  /** Species name, shown as the input placeholder. */
  placeholder: string;
  initialValue?: string;
  /** Focus the input on mount — for forms opened by a user action. */
  autoFocus?: boolean;
  onSubmit: (name: string) => void;
}

/** Compact form for giving a glade resident a personal name. */
export function ResidentNameForm({
  label,
  submitLabel,
  placeholder,
  initialValue,
  autoFocus = false,
  onSubmit,
}: ResidentNameFormProps) {
  const [draft, setDraft] = useState(initialValue ?? "");
  const inputId = useId();

  return (
    <Form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(draft);
      }}
    >
      <Label htmlFor={inputId}>{label}</Label>
      <Row>
        <Input
          autoComplete="off"
          autoFocus={autoFocus}
          id={inputId}
          maxLength={24}
          name="resident-name"
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          spellCheck={false}
          value={draft}
        />
        <Button
          disabled={draft.trim() === ""}
          size="sm"
          type="submit"
          variant="outline"
        >
          {submitLabel}
        </Button>
      </Row>
    </Form>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
`;

const Label = styled.label`
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink-quiet);
`;

const Row = styled.div`
  display: flex;
  gap: 0.5rem;
`;

const Input = styled(TextInput)`
  flex: 1;
  min-width: 0;
  width: 10rem;
`;
