// Grammaire commune aux notes et aux transcriptions relues.
export function readMeasure(raw: string) {
  const text = raw
    .trim()
    .replace(/\bmillimètres?\b/gi, "mm")
    .replace(/\bcentimètres?\b/gi, "cm")
    .replace(/\bmètres?\b/gi, "m")
    .replace(
      /^(?:quantité\s*:?\s*)?(un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+/i,
      (_, n: string) =>
        String(
          [
            "une",
            "un",
            "deux",
            "trois",
            "quatre",
            "cinq",
            "six",
            "sept",
            "huit",
            "neuf",
            "dix",
          ].indexOf(n.toLowerCase()) || 1,
        ) + " ",
    );
  const match = text.match(
    /^(?:(?:qt[ée]|quantité)\s*:?\s*)?(\d{1,4})\s+(?:[x×]\s*)?([A-Z0-9-]+)\s*[:,;]?\s+(?:largeur\s*:?\s*)?(\d{1,4}(?:[.,]\d{1,3})?)\s*(mm|cm|m)?\s*(?:[x×]|sur|par|,?\s*hauteur\s*:?)\s*(\d{1,4}(?:[.,]\d{1,3})?)\s*(mm|cm|m)\.?$/i,
  );
  if (!match) return null;
  const mm = (raw: string, unit: string) =>
    Math.round(
      Number(raw.replace(",", ".")) *
        ({ mm: 1, cm: 10, m: 1000 }[unit.toLowerCase()] ?? NaN) *
        1000,
    ) / 1000;
  return {
    ref: match[2].toUpperCase(),
    qty: +match[1],
    w: mm(match[3], match[4] || match[6]),
    h: mm(match[5], match[6]),
  };
}
export function uncertainRows(notes: string) {
  return notes
    .split("\n")
    .flatMap((row, i) =>
      !readMeasure(row) &&
      /illisible|incertain|inconnu|à vérifier|manquant|largeur|hauteur|fenêtre|porte\b|baie\b|\d\s*(?:mm|cm|m\b|[×x]|sur\b|par\b)|\b[A-Z]+-[A-Z]+-/i.test(
        row,
      )
        ? [i + 1]
        : [],
    );
}
