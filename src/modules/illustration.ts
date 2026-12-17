/** Schéma de catalogue générique, sans photo ni cote de fabrication. */
export function drawing(name: string) {
  const door = name.startsWith("Porte"),
    shutter = name.startsWith("Volet"),
    cabinet = /Dressing|Bibliothèque/.test(name);
  const w = door ? 50 : 110,
    x = (144 - w) / 2;
  const strips = shutter ? 14 : cabinet ? 4 : 0;
  const panel = door || cabinet ? "#cfa47d" : shutter ? "#d8dddc" : "#d9eaf1";
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="432" height="330" viewBox="0 0 144 110"><rect width="144" height="110" fill="#f3f5f4"/><g stroke="#394841"><rect x="' +
    x +
    '" y="10" width="' +
    w +
    '" height="89" stroke-width="4" fill="' +
    panel +
    '"/>' +
    (!door && !shutter ? '<path stroke-width="4" d="M72 10V99"/>' : "") +
    Array.from(
      { length: strips },
      (_, i) =>
        '<path d="M' +
        x +
        " " +
        (10 + (89 * (i + 1)) / (strips + 1)) +
        "h" +
        w +
        '"/>',
    ).join("") +
    (door
      ? '<path stroke-width="3" d="M86 54h8"/>'
      : !strips
        ? '<path stroke="#fff" stroke-width="2" d="M29 44l22-22M31 53l15-15M87 85l20-20M93 89l11-11"/>'
        : "") +
    '<path stroke-width="3" d="M' +
    (x - 4) +
    " 101h" +
    (w + 8) +
    '"/></g></svg>'
  );
}
