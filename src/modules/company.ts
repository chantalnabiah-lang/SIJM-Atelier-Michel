import { z } from "zod";

// Instantané public uniquement. Ne jamais sérialiser l'environnement complet.
export function company() {
  const field = (max: number) => z.string().trim().min(1).max(max).optional();
  return z
    .object({
      siret: z
        .string()
        .regex(/^\d{14}$/)
        .optional(),
      contact: field(120),
      rge: field(60),
      insurance: field(250),
      mediator: field(250),
    })
    .parse({
      siret: process.env.MICHEL_SIRET?.replaceAll(" ", "") || undefined,
      contact: process.env.MICHEL_CONTACT || undefined,
      rge: process.env.MICHEL_RGE || undefined,
      insurance: process.env.MICHEL_ASSURANCE || undefined,
      mediator: process.env.MICHEL_MEDIATEUR || undefined,
    });
}
