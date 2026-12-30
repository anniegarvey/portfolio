import { z } from "zod";

const IdSchema = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase words joined by hyphens");

const TextSchema = z.string().trim().min(1);

const SourceIdsSchema = z.array(IdSchema).default([]);

/** A domain or neurotype: something traits are grouped by. */
export const GroupSchema = z.strictObject({ id: IdSchema, name: TextSchema });

export const DomainSchema = GroupSchema.extend({
  /** Where its circle sits on the constellation, clockwise from the top. */
  seat: z.int().min(0).max(6),
});

export const SourceSchema = z.strictObject({
  id: IdSchema,
  citation: TextSchema,
  url: z.url().optional(),
  type: z.enum([
    "diagnostic-criteria",
    "peer-reviewed",
    "clinical-guidance",
    "lived-experience",
  ]),
  /** When someone confirmed what the source supports. Unset for a lead. */
  date_checked: z.iso.date().optional(),
});

const NameVariantSchema = z.strictObject({
  term: TextSchema,
  used_by: z
    .enum(["diagnostic", "research", "clinical", "community"])
    .optional(),
  sources: SourceIdsSchema,
  note: TextSchema.optional(),
});

const NeurotypeLinkSchema = z
  .strictObject({
    id: IdSchema,
    evidence: z.enum(["diagnostic", "research", "reported"]),
    /** Criterion numbers only: the DSM's wording is copyrighted. */
    criteria: z.array(TextSchema).default([]),
    sources: SourceIdsSchema,
    /** Shown beside the evidence level, e.g. that findings are mixed. */
    note: TextSchema.optional(),
  })
  .refine((link) => link.evidence !== "diagnostic" || link.criteria.length, {
    path: ["criteria"],
    message: "A diagnostic link must cite its criteria",
  });

const ScaleSchema = z.strictObject({
  /** Goes up whenever a description changes meaning. */
  version: z.int().positive(),
  /** What scores of 0, 2 and 4 look like. */
  low: TextSchema,
  mid: TextSchema,
  high: TextSchema,
  sources: SourceIdsSchema,
});

const ExampleSchema = z
  .strictObject({
    text: TextSchema,
    /** Shows the example beside that scale description. */
    level: z.enum(["low", "mid", "high"]).optional(),
    kind: z.enum(["illustrative", "lived-experience"]).default("illustrative"),
    neurotypes: z.array(IdSchema).default([]),
    source: IdSchema.optional(),
  })
  .refine((example) => example.kind === "illustrative" || example.source, {
    path: ["source"],
    message: "A lived-experience example must have a source",
  });

/** One way a trait can help or be hard. */
const EffectSchema = z.strictObject({
  text: TextSchema,
  /** What makes the difference, reading on from "when". */
  when: TextSchema.optional(),
  sources: SourceIdsSchema,
});

/** A strategy that several traits share, so its caveat is only written once. */
export const SharedStrategySchema = z
  .strictObject({
    id: IdSchema,
    text: TextSchema,
    /** What to know before trying it, whichever trait it's for. */
    caveat: TextSchema.optional(),
    /** For the caveat. Each trait cites its own for how the strategy helps. */
    sources: SourceIdsSchema,
  })
  .refine(({ caveat, sources }) => !caveat || sources.length, {
    path: ["sources"],
    message: "A caveat must have a source",
  });

/** What people do about a trait's hard parts: a shared strategy, or its own. */
const StrategySchema = EffectSchema.extend({
  text: TextSchema.optional(),
  /** The id of a shared strategy, instead of text. */
  shared: IdSchema.optional(),
}).refine(({ text, shared }) => !text !== !shared, {
  message: "A strategy needs either text or the id of a shared one",
});

/**
 * One file in data/trait-map/traits. `to_check` holds open questions for
 * whoever reviews the trait, so it's dropped here and can't reach a page.
 */
export const TraitSchema = z
  .strictObject({
    /** Permanent: visitors' saved maps and links rely on it. */
    id: IdSchema,
    name: TextSchema,
    subtitle: TextSchema,
    /** An overview points to other traits and isn't scored. */
    kind: z.enum(["trait", "overview", "related-experience"]),
    names: z.array(NameVariantSchema),
    domain: IdSchema.optional(),
    /**
     * Its permanent place in its domain's circle on the constellation, counting
     * outwards from the middle. A new trait takes the next number, so that
     * nobody's stars move.
     */
    star: z.int().positive().optional(),
    neurotypes: z.array(NeurotypeLinkSchema),
    scale: ScaleSchema.optional(),
    examples: z.array(ExampleSchema).default([]),
    /** Both lists must be there, so an empty one is a choice, not a slip. */
    can_help: z.array(EffectSchema),
    can_be_hard: z.array(EffectSchema),
    /** What people do about the hard parts, not what the trait is good for. */
    strategies: z.array(StrategySchema).default([]),
    status: z.enum(["draft", "reviewed"]),
    last_reviewed: z.iso.date().optional(),
    to_check: z.array(TextSchema).default([]),
    description: TextSchema,
  })
  .superRefine((trait, ctx) => {
    const problem = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    if (trait.kind === "overview" && trait.scale) {
      problem(["scale"], "An overview isn't scored, so it can't have a scale");
    }
    if (trait.kind !== "overview" && !trait.scale) {
      problem(["scale"], "Everything except an overview needs a scale");
    }
    if (trait.scale && !trait.star) {
      problem(["star"], "Everything with a scale needs a place");
    }
    if (trait.kind !== "related-experience" && !trait.domain) {
      problem(["domain"], "Everything except a related experience needs one");
    }

    if (trait.status !== "reviewed") return;
    if (!trait.last_reviewed) {
      problem(["last_reviewed"], "A reviewed trait needs the date");
    }
    const needSource = "A reviewed trait needs a source here";
    trait.neurotypes.forEach((link, i) => {
      if (!link.sources.length) problem(["neurotypes", i], needSource);
    });
    trait.names.forEach((variant, i) => {
      if (!variant.sources.length) problem(["names", i], needSource);
      if (!variant.used_by) {
        problem(
          ["names", i, "used_by"],
          "A reviewed trait must say who uses it",
        );
      }
    });
    for (const list of ["can_help", "can_be_hard", "strategies"] as const) {
      trait[list].forEach((effect, i) => {
        if (!effect.sources.length) problem([list, i], needSource);
      });
    }
    const effects = trait.can_help.length + trait.can_be_hard.length;
    if (trait.kind !== "overview" && effects === 0) {
      problem(["can_help"], "A reviewed trait needs a way it helps or is hard");
    }
    if (trait.scale && !trait.scale.sources.length) {
      problem(["scale"], needSource);
    }
  })
  .transform(({ to_check: _hidden, ...shown }) => shown);

/** How two traits relate. Listed once, and shown on both. */
export const ConnectionSchema = z
  .strictObject({
    traits: z.tuple([IdSchema, IdSchema]),
    /** With feeds-into, the first trait feeds into the second. */
    kind: z.enum(["overlaps", "contrasts", "feeds-into"]),
    sources: SourceIdsSchema,
  })
  .refine(({ traits }) => traits[0] !== traits[1], {
    path: ["traits"],
    message: "A trait can't connect to itself",
  })
  .refine(({ kind, sources }) => kind !== "feeds-into" || sources.length, {
    path: ["sources"],
    message: "Feeds-into claims a direction, so it must have a source",
  });

export type Domain = z.infer<typeof DomainSchema>;
export type Connection = z.infer<typeof ConnectionSchema>;
export type Group = z.infer<typeof GroupSchema>;
export type Source = z.infer<typeof SourceSchema>;
export type SharedStrategy = z.infer<typeof SharedStrategySchema>;
export type Effect = z.infer<typeof EffectSchema>;
/** A trait as its file has it, before shared strategies are filled in. */
export type TraitFile = z.infer<typeof TraitSchema>;
export type Trait = Omit<TraitFile, "strategies"> & {
  strategies: (Effect & { caveat?: string })[];
};
