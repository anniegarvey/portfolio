"use client";

import { Plus } from "lucide-react";
import { styled } from "next-yak";
import { useId, useState } from "react";
import { Button } from "@/components/Button";
import {
  getEnergyTypeDescription,
  getEnergyTypeIcon,
  getSignalQuestions,
} from "../../../lib/energy-planner/capacityReadings";
import { useEnergyPlanner } from "../../../lib/energy-planner/context";
import {
  ENERGY_TYPE_ICONS,
  type EnergyTypeIcon,
  PRESET_ENERGY_TYPES,
} from "../../../lib/energy-planner/schema";
import { Modal } from "../../Modal";
import { EnergyTypeIcon as EnergyTypeIconMark, ICONS } from "../EnergyTypeIcon";

const DEFAULT_ICON: EnergyTypeIcon = "zap";

const presetType = (label: string) => ({
  id: "",
  label,
  color: "#000000",
  isPreset: false,
});

/** One signal per line; blank lines and stray spaces are dropped. */
const parseSignals = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

function EnergyTypeDialog({
  isOpen,
  onClose,
  onSave,
  editingType,
  label,
  setLabel,
  color,
  setColor,
  icon,
  setIcon,
  signals,
  setSignals,
  description,
  setDescription,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  editingType: string | null;
  label: string;
  setLabel: (label: string) => void;
  color: string;
  setColor: (color: string) => void;
  icon: EnergyTypeIcon;
  setIcon: (icon: EnergyTypeIcon) => void;
  signals: string;
  setSignals: (signals: string) => void;
  description: string;
  setDescription: (description: string) => void;
}) {
  const labelId = useId();
  const colorId = useId();
  const signalsId = useId();
  const descriptionId = useId();

  const handlePresetClick = (preset: (typeof PRESET_ENERGY_TYPES)[number]) => {
    setLabel(preset.label);
    setColor(preset.color);
    setIcon(preset.icon);
    setSignals(getSignalQuestions(presetType(preset.label)).join("\n"));
    setDescription(getEnergyTypeDescription(presetType(preset.label)));
  };

  return (
    <Modal
      description="Manage what energy types matter most to you."
      isOpen={isOpen}
      onClose={onClose}
      showDescription
      title={editingType ? "Edit Energy Type" : "Add Energy Type"}
    >
      <FormField>
        <Label htmlFor={labelId}>Label</Label>
        <Input
          id={labelId}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="e.g., Executive Functioning"
          type="text"
          value={label}
        />
      </FormField>

      <FormField>
        <Label>Preset Suggestions</Label>
        <PresetGrid>
          {PRESET_ENERGY_TYPES.map((preset) => {
            const { Icon } = ICONS[preset.icon];
            return (
              <Button
                fullWidth
                key={preset.label}
                leftIcon={
                  <TypeIcon $color={preset.color}>
                    <Icon aria-hidden size={14} />
                  </TypeIcon>
                }
                onClick={() => handlePresetClick(preset)}
                variant="outline"
              >
                {preset.label}
              </Button>
            );
          })}
        </PresetGrid>
      </FormField>

      <FormField>
        <Label htmlFor={colorId}>Color</Label>
        <ColorPickerWrapper>
          <ColorInput
            id={colorId}
            onChange={(e) => setColor(e.target.value)}
            type="color"
            value={color}
          />
          <ColorValue>{color}</ColorValue>
        </ColorPickerWrapper>
      </FormField>

      <IconFieldset>
        <Legend>Icon</Legend>
        <IconGrid>
          {ENERGY_TYPE_ICONS.map((name) => {
            const { Icon, label: iconLabel } = ICONS[name];
            return (
              <IconOption $color={color} key={name} title={iconLabel}>
                <input
                  aria-label={iconLabel}
                  checked={icon === name}
                  name="energy-type-icon"
                  onChange={() => setIcon(name)}
                  type="radio"
                />
                <Icon aria-hidden size={18} />
              </IconOption>
            );
          })}
        </IconGrid>
      </IconFieldset>

      <FormField>
        <Label htmlFor={descriptionId}>Description</Label>
        <Hint>
          What this energy covers and what drains it. Shown from the info button
          beside its name.
        </Hint>
        <TextArea
          id={descriptionId}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g., Noise, light and busy places. Runs low after a crowded day."
          rows={3}
          value={description}
        />
      </FormField>

      <FormField>
        <Label htmlFor={signalsId}>Signals to notice (one per line)</Label>
        <Hint>
          Shown as &ldquo;Not sure? Notice signals&rdquo; when you rate this
          energy.
        </Hint>
        <TextArea
          id={signalsId}
          onChange={(e) => setSignals(e.target.value)}
          placeholder="e.g., Can I begin a familiar task?"
          rows={4}
          value={signals}
        />
      </FormField>

      <DialogActions>
        <Button intent="secondary" onClick={onClose} variant="outline">
          Cancel
        </Button>
        <Button intent="secondary" onClick={onSave}>
          {editingType ? "Update" : "Add"}
        </Button>
      </DialogActions>
    </Modal>
  );
}

function EnergyTypeManagerContent() {
  const { energyTypes, addEnergyType, updateEnergyType, removeEnergyType } =
    useEnergyPlanner();
  const [isOpen, setIsOpen] = useState(false);
  const [editingType, setEditingType] = useState<string | null>(null);
  const [deleteCandidateId, setDeleteCandidateId] = useState<string | null>(
    null,
  );
  const [label, setLabel] = useState("");
  const [color, setColor] = useState("#14b8a6");
  const [icon, setIcon] = useState<EnergyTypeIcon>(DEFAULT_ICON);
  const [signals, setSignals] = useState("");
  const [description, setDescription] = useState("");

  const handleOpenDialog = (typeId?: string) => {
    if (typeId) {
      const type = energyTypes.find((t) => t.id === typeId);
      if (type) {
        setEditingType(typeId);
        setLabel(type.label);
        setColor(type.color);
        setIcon(getEnergyTypeIcon(type));
        setSignals(getSignalQuestions(type).join("\n"));
        setDescription(getEnergyTypeDescription(type));
      }
    } else {
      setEditingType(null);
      setLabel("");
      setColor("#14b8a6");
      setIcon(DEFAULT_ICON);
      setSignals("");
      setDescription("");
    }
    setIsOpen(true);
  };

  const handleClose = () => {
    setIsOpen(false);
    setEditingType(null);
    setLabel("");
    setColor("#14b8a6");
    setIcon(DEFAULT_ICON);
    setSignals("");
    setDescription("");
  };

  const handleSave = () => {
    if (!label.trim()) return;

    if (editingType) {
      const existingType = energyTypes.find((t) => t.id === editingType);
      if (existingType) {
        updateEnergyType({
          ...existingType,
          label: label.trim(),
          color,
          icon,
          signals: parseSignals(signals),
          description: description.trim(),
        });
      }
    } else {
      addEnergyType({
        label: label.trim(),
        color,
        icon,
        signals: parseSignals(signals),
        description: description.trim(),
      });
    }
    handleClose();
  };

  const handleDeleteCallback = (e: React.MouseEvent, typeId: string) => {
    e.stopPropagation();
    setDeleteCandidateId(typeId);
  };

  const confirmDelete = () => {
    removeEnergyType(deleteCandidateId as string);
    setDeleteCandidateId(null);
  };

  const cancelDelete = () => {
    setDeleteCandidateId(null);
  };

  return (
    <>
      <Button
        fullWidth
        intent="secondary"
        leftIcon={<Plus size={16} />}
        onClick={() => handleOpenDialog()}
        style={{ marginBottom: "16px" }}
      >
        Add Energy Type
      </Button>

      <TypeList>
        {energyTypes.map((type) => (
          <TypeItem key={type.id}>
            <TypeIcon $color={type.color}>
              <EnergyTypeIconMark type={type} />
            </TypeIcon>
            <TypeLabel>{type.label}</TypeLabel>
            <Actions>
              <Button
                aria-label={`Edit ${type.label}`}
                onClick={() => handleOpenDialog(type.id)}
                size="sm"
                variant="outline"
              >
                Edit
              </Button>
              <Button
                aria-label={`Delete ${type.label}`}
                onClick={(e) => handleDeleteCallback(e, type.id)}
                size="sm"
                variant="outline"
              >
                Delete
              </Button>
            </Actions>
          </TypeItem>
        ))}
      </TypeList>

      <EnergyTypeDialog
        color={color}
        description={description}
        editingType={editingType}
        icon={icon}
        isOpen={isOpen}
        label={label}
        onClose={handleClose}
        onSave={handleSave}
        setColor={setColor}
        setDescription={setDescription}
        setIcon={setIcon}
        setLabel={setLabel}
        setSignals={setSignals}
        signals={signals}
      />

      <Modal
        description="Are you sure you want to delete this energy type?"
        isOpen={!!deleteCandidateId}
        onClose={cancelDelete}
        showDescription
        title="Delete Energy Type"
      >
        <DialogActions>
          <Button intent="secondary" onClick={cancelDelete} variant="outline">
            Cancel
          </Button>
          <Button intent="danger" onClick={confirmDelete}>
            Delete
          </Button>
        </DialogActions>
      </Modal>
    </>
  );
}

interface EnergyTypeManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function EnergyTypeManagerModal({
  isOpen,
  onClose,
}: EnergyTypeManagerModalProps) {
  return (
    <Modal
      description="Manage what energy types matter most to you."
      isOpen={isOpen}
      onClose={onClose}
      showDescription
      title="Manage Energy Types"
    >
      <EnergyTypeManagerContent />
    </Modal>
  );
}

const TypeList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const TypeItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem;
  background-color: light-dark(var(--surface), var(--color-grey-700));
  border-radius: 0.25rem;
  border: 1px solid light-dark(var(--color-grey-200), var(--color-grey-600));
`;

const TypeLabel = styled.span`
  flex: 1;
  font-weight: 500;
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
`;

const Actions = styled.div`
  display: flex;
  gap: 0.5rem;
`;

const FormField = styled.div`
  margin-bottom: 1.5rem;
`;

const Label = styled.label`
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  font-size: 0.875rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const Input = styled.input`
  width: 100%;
  padding: 0.5rem;
  border: 1px solid var(--color-grey-500);
  border-radius: 0.25rem;
  background: light-dark(var(--surface), var(--color-grey-700));
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
  font-size: 1rem;

  &:focus-visible {
    outline: none;
    border-color: var(--color-teal-500);
    box-shadow: 0 0 0 2px var(--color-teal-200);
  }
`;

const PresetGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.5rem;
`;

const ColorPickerWrapper = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const ColorInput = styled.input`
  width: 4rem;
  height: 2.5rem;
  border: 1px solid var(--color-grey-500);
  border-radius: 0.25rem;
  cursor: pointer;
`;

const ColorValue = styled.span`
  font-family: monospace;
  font-size: 0.875rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const DialogActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-top: 1.5rem;
`;

const TypeIcon = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border-radius: 999px;
  background-color: ${({ $color }) => `${$color}30`};
  border: 1px solid ${({ $color }) => `${$color}80`};
  color: light-dark(var(--color-grey-800), var(--color-grey-100));
`;

const IconFieldset = styled.fieldset`
  border: none;
  padding: 0;
  margin: 0 0 1.5rem;
`;

const Legend = styled.legend`
  margin-bottom: 0.5rem;
  font-weight: 500;
  font-size: 0.875rem;
  color: light-dark(var(--color-grey-700), var(--color-grey-300));
`;

const IconGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
  gap: 0.5rem;
`;

// The radio covers the tile so the whole 44px square is the touch target
const IconOption = styled.label<{ $color: string }>`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  border-radius: 6px;
  border: 1px solid light-dark(var(--color-grey-300), var(--color-grey-600));
  color: light-dark(var(--color-grey-700), var(--color-grey-200));
  cursor: pointer;

  input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }

  &:has(input:checked) {
    border: 2px solid ${({ $color }) => $color};
    background-color: ${({ $color }) => `${$color}30`};
    color: light-dark(var(--color-grey-900), var(--color-grey-50));
  }

  &:has(input:focus-visible) {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 2px;
  }
`;

const Hint = styled.p`
  margin: -0.25rem 0 0.5rem;
  font-size: 0.8rem;
  color: light-dark(var(--color-grey-600), var(--color-grey-400));
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: 0.5rem;
  border: 1px solid var(--color-grey-500);
  border-radius: 0.25rem;
  background: light-dark(var(--surface), var(--color-grey-700));
  color: light-dark(var(--color-grey-900), var(--color-grey-100));
  font-family: inherit;
  font-size: 1rem;
  resize: vertical;

  &:focus-visible {
    outline: 2px solid var(--color-primary-500);
    outline-offset: 1px;
  }
`;
