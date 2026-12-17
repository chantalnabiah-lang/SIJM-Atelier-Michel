import { drawing } from "./illustration";
import sharp from "sharp";
import { PDFDocument } from "pdf-lib";
import {
  Document,
  Image as PdfImage,
  Page,
  Text,
  View,
  Svg,
  Rect,
  Line,
  renderToBuffer,
} from "@react-pdf/renderer";
import { Quote, numberOf } from "./model";
import { money } from "./pricing";
const fmt = (n: number) => money(n).replace(/[\u202f\u00a0]/g, " ");
function Mark() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Rect
        x="1"
        y="1"
        width="22"
        height="22"
        stroke="#264e42"
        fill="#e1ede8"
      />
      <Line x1="12" y1="1" x2="12" y2="23" stroke="#264e42" />
      <Line x1="1" y1="9" x2="23" y2="9" stroke="#264e42" />
    </Svg>
  );
}
export async function render(q: Quote, photos = new Map<string, Buffer>()) {
  const r = q.result;
  const drawings = new Map<string, Buffer>();
  for (const row of r.rows) {
    if (!row.photo && row.name.includes(" mm ×") && !drawings.has(row.name)) {
      drawings.set(
        row.name,
        await sharp(Buffer.from(drawing(row.name)))
          .png()
          .toBuffer(),
      );
    }
  }
  const style = {
    padding: 38,
    fontSize: 10,
    lineHeight: 1.45,
    color: "#222221",
  };
  const buffer = await renderToBuffer(
    <Document>
      <Page size="A4" style={style}>
        <Mark />
        <Text style={{ fontSize: 18, color: "#23564c", marginBottom: 6 }}>
          LES ATELIERS MICHEL
        </Text>
        <Text>
          {q.params.adresse_depart} · 02 00 00 00 00 · devis@example.invalid
        </Text>
        <Text>
          SIRET 000 000 000 00000 · Décennale Démo France D-000 · RGE démo 001
        </Text>
        <Text style={{ fontSize: 16, marginTop: 16, marginBottom: 6 }}>
          {numberOf(q)} ·{" "}
          {new Date(q.at).toLocaleDateString("fr-FR", {
            timeZone: "Europe/Paris",
          })}{" "}
          · valable {q.params.validite_devis_jours} jours
        </Text>
        <Text>
          {q.client} · {q.address} · {q.phone} · {q.contact}
        </Text>
        <Text style={{ marginVertical: 10 }}>
          Cotes confirmées par métré définitif avant fabrication. Visuels
          indicatifs. {q.input.options}
        </Text>
        <View
          style={{
            flexDirection: "row",
            padding: 6,
            backgroundColor: "#222221",
            color: "white",
            fontSize: 9,
          }}
        >
          <Text style={{ flex: 1 }}>DÉSIGNATION ET QUANTITÉ</Text>
          <Text>TVA</Text>
          <Text style={{ width: 90, textAlign: "right" }}>MONTANT HT</Text>
        </View>
        {r.rows.map((v, i) => (
          <View
            key={i}
            wrap={false}
            style={{
              flexDirection: "row",
              borderBottom: "1 solid #dddddd",
              paddingVertical: 5,
              alignItems: "center",
              gap: 6,
            }}
          >
            {v.photo ? (
              <PdfImage
                src={{ data: photos.get(v.photo)!, format: "jpg" }}
                style={{ width: 80, height: 60, objectFit: "contain" }}
              />
            ) : (
              drawings.has(v.name) && (
                <PdfImage
                  src={{ data: drawings.get(v.name)!, format: "png" }}
                  style={{ width: 80, height: 60, objectFit: "contain" }}
                />
              )
            )}
            <Text style={{ flex: 1 }}>
              {v.name.replace("→ chantier", "vers " + q.address)}
            </Text>
            <Text>
              {v.tax ? v.tax.toLocaleString("fr-FR") + " %" : "Prorata"}
            </Text>
            <Text style={{ width: 83, textAlign: "right" }}>
              {fmt(v.amount)} HT
            </Text>
          </View>
        ))}
        <View wrap={false} style={{ marginTop: 14, textAlign: "right" }}>
          {r.taxes.map((t) => (
            <Text key={t.rate}>
              Base HT {fmt(t.ht)} · TVA {t.rate.toLocaleString("fr-FR")} % ·{" "}
              {fmt(t.vat)}
            </Text>
          ))}
          <Text>Total HT {fmt(r.ht)}</Text>
          <Text style={{ fontSize: 16 }}>
            Total TTC{r.pending ? " estimatif" : ""} · {fmt(r.total)}
          </Text>
          {r.pending && (
            <Text>
              Prix indicatif, sous réserve de confirmation fournisseur. En cas
              d’écart significatif sur le montant total après confirmation
              fournisseur, un devis révisé vous sera soumis avant toute
              commande.
            </Text>
          )}
        </View>
      </Page>
      <Page size="A4" style={style}>
        <Text style={{ fontSize: 18 }}>Conditions et accord · {q.client}</Text>
        {[
          "Compris : fournitures, prestations et déplacements chiffrés dans les lignes du devis.",
          "Non compris : raccordements, reprise de maçonnerie, peinture et ouvrages hors devis.",
          "Garanties : parfait achèvement 1 an, bon fonctionnement 2 ans, décennale 10 ans selon les travaux concernés.",
          "Médiateur fictif de la consommation : Médiation Démo, 1 rue Exemple, Angers · mediation@example.invalid.",
          "Souhaitez-vous conserver les pièces remplacées ? Oui / Non",
          ...(r.taxes.some((t) => t.rate < 20)
            ? [
                "Attestation de TVA réduite : je certifie que les travaux éligibles portent sur un logement achevé depuis plus de deux ans. Adresse, date et signature : ____________________",
              ]
            : []),
          "Bon pour accord · date et signature : _________________________",
          "Droit de rétractation de 14 jours pour les contrats à distance ou hors établissement éligibles. Adresser le formulaire ci-dessous à l’entreprise avant expiration du délai. Les biens personnalisés peuvent être exclus.",
          "Formulaire de rétractation · Les Ateliers Michel, " +
            q.params.adresse_depart,
          "Je vous notifie ma rétractation du contrat relatif au devis " +
            numberOf(q) +
            ".",
          "Commande du : __________  Reçue le : __________",
          "Nom et adresse : __________________________________________",
          "Date et signature : _________________________________________",
        ].map((t) => (
          <Text key={t} style={{ marginTop: 18 }}>
            {t}
          </Text>
        ))}
      </Page>
    </Document>,
  );

  // Numéroter les pages réellement produites, y compris les débordements.
  const doc = await PDFDocument.load(buffer);
  const pages = doc.getPages();
  pages.forEach((page, i) =>
    page.drawText(
      numberOf(q) +
        "   /   Document pédagogique fictif   /   " +
        (i + 1) +
        " sur " +
        pages.length,
      { x: 38, y: 18, size: 9 },
    ),
  );
  return Buffer.from(await doc.save());
}
