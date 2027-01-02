# The My map file

What the trait map's Save or share menu exports and imports, and what it keeps in the browser under `trait-map-my-map`. The schema is in `src/lib/neurodiversity/traitMap/myMap.ts`.

```json
{
  "format": 1,
  "answers": {
    "stimming": { "answer": 3, "scaleVersion": 1, "effect": "helps" },
    "distractibility": { "answer": "not-sure", "scaleVersion": 1 },
    "eye-contact-differences": { "answer": "skip", "scaleVersion": 1 }
  },
  "exported": "2026-12-29"
}
```

- **`format`**: goes up if a change means that older code would misread a file.
- **`answers`**: one entry for each trait answered, by the trait's permanent id. A trait that isn't there hasn't been answered.
  - **`answer`**: a whole number from 0 to 4, `"not-sure"` or `"skip"`. Higher means it applies more.
  - **`scaleVersion`**: the version of the trait's scale that was answered. If the trait's own `scale.version` has moved on, My map asks whether the answer still fits.
  - **`effect`**: optional. `"helps"`, `"hard"`, `"both"`, `"depends"` or `"neither"`. Never changes the score.
- **`exported`**: the day of the export, only in files.

Importing replaces the whole map. Answers for traits the site doesn't know are kept but not shown.

## Share links

A share link is the constellation's address with the same answers after `#map=`, which browsers don't send to the site. It has to stay short, because some apps cut off or refuse links over about 2,000 characters. A whole map is about 130 characters, and each new trait adds one.

- The format comes first, then one letter for each trait, in the order of `src/lib/neurodiversity/traitMap/shareOrder.ts`. Traits after the last one answered are left out.
- `A` means not answered. The other letters cover each answer with each effect, in the order of `LINK_ANSWERS` and `LINK_EFFECTS` in `myMap.ts`: `B` to `H` are 0 to 4, not sure and skip with no effect, `I` to `O` are the same with "helps", and so on.
- A number after a letter is the scale's version, unless it's 1.

Links that people have sent have to keep working. So a new trait goes at the end of `shareOrder.ts`, nothing in it ever moves or goes, and a letter never changes its meaning. Opening a link shows that map without changing the visitor's own, until they choose to save it.
