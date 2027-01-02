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

A share link is the constellation's address with the same answers after `#map=`, which browsers don't send to the site. For example, `#map=1.stimming.3h.distractibility.n`:

- The format comes first, then each trait's id and its answer, all split by dots.
- The answer is `0` to `4`, `n` for not sure or `s` for skip. Then the effect, if there is one: `h` helps, `g` hard (gets in the way), `b` both, `d` depends or `x` neither. Then the scale's version, unless it's 1.

Links that people have sent have to keep working, so never change what a letter means. Opening one shows that map without changing the visitor's own, until they choose to save it.
