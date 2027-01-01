"use client";

import { styled } from "next-yak";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/Button";
import type { WellnessMetric } from "@/lib/wellness/schema";
import { TextInput } from "../../Field/Field";
import { Modal } from "../../Modal";

interface WellnessMetricFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (metric: Omit<WellnessMetric, "id"> | WellnessMetric) => void;
  editingMetric?: WellnessMetric | null;
}

export function WellnessMetricFormModal({
  isOpen,
  onClose,
  onSubmit,
  editingMetric,
}: WellnessMetricFormModalProps) {
  const [label, setLabel] = useState("");
  const [lowLabel, setLowLabel] = useState("");
  const [highLabel, setHighLabel] = useState("");
  const labelId = useId();
  const lowLabelId = useId();
  const highLabelId = useId();

  useEffect(() => {
    if (isOpen) {
      if (editingMetric) {
        setLabel(editingMetric.label);
        setLowLabel(editingMetric.lowLabel ?? "");
        setHighLabel(editingMetric.highLabel ?? "");
      } else {
        setLabel("");
        setLowLabel("");
        setHighLabel("");
      }
    }
  }, [isOpen, editingMetric]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;

    const metric = {
      ...(editingMetric ?? {}),
      label: label.trim(),
      lowLabel: lowLabel.trim() || undefined,
      highLabel: highLabel.trim() || undefined,
    };
    onSubmit(metric as Omit<WellnessMetric, "id"> | WellnessMetric);
    onClose();
  };

  return (
    <Modal
      description={
        editingMetric
          ? "Update this metric's name and endpoint labels."
          : "Add a new metric to your wellness check."
      }
      isOpen={isOpen}
      onClose={onClose}
      title={editingMetric ? "Edit Metric" : "Add Metric"}
    >
      <Form onSubmit={handleSubmit}>
        <FormGroup>
          <Label htmlFor={labelId}>Metric name</Label>
          <Input
            autoComplete="off"
            autoFocus
            id={labelId}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g., Sleep quality"
            required
            value={label}
          />
        </FormGroup>

        <EndpointRow>
          <FormGroup>
            <Label htmlFor={lowLabelId}>Low label (optional)</Label>
            <Input
              autoComplete="off"
              id={lowLabelId}
              onChange={(e) => setLowLabel(e.target.value)}
              placeholder="e.g., Low"
              value={lowLabel}
            />
          </FormGroup>
          <FormGroup>
            <Label htmlFor={highLabelId}>High label (optional)</Label>
            <Input
              autoComplete="off"
              id={highLabelId}
              onChange={(e) => setHighLabel(e.target.value)}
              placeholder="e.g., Great"
              value={highLabel}
            />
          </FormGroup>
        </EndpointRow>

        <Actions>
          <Button intent="secondary" onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button type="submit">
            {editingMetric ? "Save Changes" : "Add Metric"}
          </Button>
        </Actions>
      </Form>
    </Modal>
  );
}

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
`;

const EndpointRow = styled.div`
  display: flex;
  gap: 12px;
`;

const Label = styled.label`
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink);
`;

const Input = styled(TextInput)`
  width: 100%;
`;

const Actions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 8px;
`;
