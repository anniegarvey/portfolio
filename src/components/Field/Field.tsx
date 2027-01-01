import { css, styled } from "next-yak";

const field = css`
  min-height: 44px;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--field-border);
  border-radius: var(--radius-md);
  background: var(--field-background);
  color: var(--ink);
  font: inherit;
  /* Any smaller and iPhones zoom the page in when the field is tapped */
  font-size: var(--text-md);

  &::placeholder {
    color: var(--ink-quiet);
    opacity: 1;
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

/** The site's form fields. Wrap one in `styled()` to give it a width. */
export const TextInput = styled.input`
  ${field}
`;

export const TextArea = styled.textarea`
  ${field}
  resize: vertical;
`;

export const NativeSelect = styled.select`
  ${field}
  cursor: pointer;
`;
