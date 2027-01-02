"use client";

import { styled } from "next-yak";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import type { MyMap } from "@/lib/neurodiversity/traitMap/myMap";
import { TextInput } from "../../Field/Field";
import { shareLink } from "./useSharedMap";

/** Shows a link that holds the whole map, to copy. */
export function ShareLink({
  map,
  isOpen,
  onClose,
  onCloseAutoFocus,
}: {
  map: MyMap;
  isOpen: boolean;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
}) {
  return (
    <Modal
      description={`Anyone with this link can see your answers. They are in the link itself, so this site never stores them. It’s a copy of your map as it is now, so later changes won’t show, and a link you’ve sent can’t be taken back.`}
      isOpen={isOpen}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      showDescription
      title="Share your map as a link"
    >
      <Link map={map} />
    </Modal>
  );
}

function Link({ map }: { map: MyMap }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  const copy = async () => {
    inputRef.current?.select();
    try {
      await navigator.clipboard.writeText(shareLink(map));
      setMessage("Link copied.");
    } catch {
      setMessage(
        "Your browser blocked copying. Copy the selected link instead.",
      );
    }
  };

  return (
    <Row>
      <label htmlFor={id}>Your link</label>
      <TextInput id={id} readOnly ref={inputRef} value={shareLink(map)} />
      <Button onClick={copy}>Copy link</Button>
      <output>{message}</output>
    </Row>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Row = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-2);
  align-items: center;

  label,
  output {
    grid-column: 1 / -1;
  }

  label {
    font-weight: 600;
  }
`;
