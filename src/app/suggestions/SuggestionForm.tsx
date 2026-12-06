"use client";

import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; number: number; url: string }
  | { kind: "error"; message: string };

export function SuggestionForm({ from }: { from?: string }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  // Hidden from people; bots that fill it are dropped by the server
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const titleId = useId();
  const descriptionId = useId();

  const canSubmit = title.trim() !== "" && description.trim() !== "";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/suggestions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, description, from, website }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ kind: "error", message: data.error });
        return;
      }
      setStatus({ kind: "sent", number: data.number, url: data.url });
      setTitle("");
      setDescription("");
    } catch {
      setStatus({
        kind: "error",
        message: "Couldn't send your suggestion. Check your connection.",
      });
    }
  }

  return (
    <>
      <Form onSubmit={handleSubmit}>
        <Field>
          <Label htmlFor={titleId}>Title</Label>
          <Input
            id={titleId}
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
            required
            value={title}
          />
        </Field>
        <Field>
          <Label htmlFor={descriptionId}>Description</Label>
          <TextArea
            id={descriptionId}
            maxLength={2000}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={6}
            value={description}
          />
        </Field>
        <Honeypot aria-hidden>
          <input
            autoComplete="off"
            name="website"
            onChange={(e) => setWebsite(e.target.value)}
            tabIndex={-1}
            value={website}
          />
        </Honeypot>
        <Button
          disabled={!canSubmit}
          loading={status.kind === "sending"}
          type="submit"
        >
          Send suggestion
        </Button>
      </Form>
      <Notice aria-live="polite" role="status">
        {status.kind === "sent" && (
          <>
            Thanks! It's issue{" "}
            <a href={status.url} rel="noopener noreferrer" target="_blank">
              #{status.number}
            </a>
            .
          </>
        )}
      </Notice>
      {status.kind === "error" && (
        <ErrorNotice role="alert">{status.message}</ErrorNotice>
      )}
    </>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  max-width: 40rem;
  margin-inline: auto;
`;

const Field = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
`;

const Label = styled.label`
  font-size: 0.9rem;
  font-weight: 600;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const Input = styled.input`
  padding: 0.5rem 0.7rem;
  font-size: 1rem;
  font-family: inherit;
  border-radius: 8px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  background: light-dark(white, var(--color-grey-900));
  color: inherit;

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 1px;
  }
`;

const TextArea = styled.textarea`
  padding: 0.5rem 0.7rem;
  font-size: 1rem;
  font-family: inherit;
  border-radius: 8px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  background: light-dark(white, var(--color-grey-900));
  color: inherit;
  resize: vertical;

  &:focus-visible {
    outline: 2px solid var(--color-primary-400);
    outline-offset: 1px;
  }
`;

const Honeypot = styled.div`
  position: absolute;
  left: -9999px;
`;

const Notice = styled.p`
  max-width: 40rem;
  margin-inline: auto;
  margin-top: 1rem;

  &:empty {
    display: none;
  }

  a {
    color: light-dark(var(--color-primary-700), var(--color-primary-300));
    text-decoration: underline;
    text-underline-offset: 2px;
  }
`;

const ErrorNotice = styled(Notice)`
  color: light-dark(var(--color-rose-700), var(--color-rose-300));
`;
