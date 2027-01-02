"use client";

import { styled } from "next-yak";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import type { MyMap } from "@/lib/neurodiversity/traitMap/myMap";

/** Asks before another map takes the place of the visitor's own. */
export function ReplaceMap({
  replaceWith,
  onReplace,
  onClose,
  onCloseAutoFocus,
}: {
  /** Null while there's nothing to ask. */
  replaceWith: MyMap | null;
  onReplace: (map: MyMap) => void;
  onClose: () => void;
  onCloseAutoFocus?: (event: Event) => void;
}) {
  return (
    <Modal
      description="The map saved in this browser will be replaced by the new one. This can’t be undone, so export yours first if you want to keep it."
      isOpen={replaceWith !== null}
      onClose={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      showDescription
      title="Replace your map?"
    >
      <Choices>
        <Button onClick={() => replaceWith && onReplace(replaceWith)}>
          Replace my map
        </Button>
        <Button intent="secondary" onClick={onClose}>
          Keep the current one
        </Button>
      </Choices>
    </Modal>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const Choices = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
`;
