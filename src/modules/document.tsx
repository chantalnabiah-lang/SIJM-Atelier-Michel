import { drawing } from "./illustration";
import sharp from "sharp";
import { PDFDocument, rgb } from "pdf-lib";
import {
  Document,
  Image as PdfImage,
  Page,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { Quote, numberOf } from "./model";
import { money } from "./pricing";
const fmt = (n: number) => money(n).replace(/[\u202f\u00a0]/g, " ");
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
  const ink = "#222221",
    orange = "#ef7900",
    line = "#ddd8d2",
    rule = "0.7 solid " + line;
  const page = {
    paddingHorizontal: 37,
    paddingTop: 35,
    paddingBottom: 48,
    fontSize: 8.7,
    lineHeight: 1.32,
    color: ink,
  };
  const bold = { fontFamily: "Helvetica-Bold" };
  const row = {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
  };
  const box = { border: rule, padding: 10, width: "49%" };
  const label = { ...bold, color: orange, fontSize: 8, marginBottom: 4 };
  const date = (at: number) =>
    new Date(at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  const visit = q.visit?.split("-").reverse().join("/") ?? "À préciser";
  const valid = new Date(q.at).toLocaleDateString("sv-SE", {
    timeZone: "Europe/Paris",
  });
  const expiry = new Date(valid + "T12:00Z");
  expiry.setUTCDate(expiry.getUTCDate() + q.params.validite_devis_jours);
  const title = (name: string) => (
    <View
      style={{
        ...row,
        borderTop: "2 solid " + orange,
        paddingVertical: 8,
        borderBottom: rule,
        alignItems: "center",
        marginBottom: 9,
      }}
    >
      <Text style={{ ...bold, fontSize: 12, width: "72%" }}>
        DEVIS N° {numberOf(q)} — {name}
      </Text>
      <Text style={{ width: "27%", textAlign: "right", fontSize: 8 }}>
        {q.client} · {date(q.at)}
      </Text>
    </View>
  );
  const header = ["Désignation", "Unité", "Qté", "PU HT", "Total HT", "TVA"];
  const groups = [
    "1 - FOURNITURES",
    "2 - MAIN-D’ŒUVRE — TAUX HORAIRE " +
      fmt(q.params.taux_horaire * 100) +
      " HT",
    "3 - DÉPLACEMENT ET FRAIS ANNEXES",
  ];
  const items = groups.map(() => [] as typeof r.rows);
  for (const v of r.rows)
    items[v.tax == null ? 2 : /^(Pose|Dépose) ·/.test(v.name) ? 1 : 0].push(v);
  const goods = items[0].reduce((n, v) => n + v.amount, 0);
  const totalRows: [string, number][] = [
    ["Total fournitures HT", goods],
    ["Total main-d’œuvre HT", r.labor],
    ["Déplacement et frais annexes HT", r.ht - goods - r.labor],
    ["Total HT", r.ht],
    ...r.taxes.map(
      (t) =>
        [
          "TVA " +
            t.rate.toLocaleString("fr-FR") +
            " % (sur " +
            fmt(t.ht) +
            ")",
          t.vat,
        ] as [string, number],
    ),
    [r.pending ? "Total TTC estimatif" : "Total TTC", r.total],
  ];
  const widths = ["52%", "9%", "7%", "13%", "13%", "6%"];
  const cells = (values: string[]) =>
    values.map((value, i) => (
      <Text
        key={i}
        style={{
          width: widths[i],
          textAlign: i === 0 ? "left" : i < 3 ? "center" : "right",
          ...(i === 4 ? bold : {}),
        }}
      >
        {value}
      </Text>
    ));
  const buffer = await renderToBuffer(
    <Document>
      <Page size="A4" style={page}>
        <View style={{ ...row, borderTop: "2 solid " + orange, paddingTop: 7 }}>
          <PdfImage
            src={process.cwd() + "/public/michel.png"}
            style={{ width: 133, height: 53 }}
          />
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ ...label, border: "1 solid " + orange, padding: 3 }}>
              MENUISERIE
            </Text>
            <Text>
              {q.company?.rge
                ? "RGE · " + q.company.rge
                : "Qualification RGE à vérifier"}
            </Text>
            <Text>Devis gratuit</Text>
          </View>
        </View>
        <Text style={{ ...bold, marginTop: 4 }}>
          Les Ateliers Michel — Menuiserie depuis 1966
        </Text>
        <Text>
          Siège : {q.params.adresse_depart} · Agence : 30 bd Carnot, 49100
          Angers
        </Text>
        <Text>
          {q.company?.contact ?? "Service commercial · Les Ateliers Michel"}
        </Text>
        <View
          style={{
            ...row,
            alignItems: "flex-end",
            marginTop: 12,
            paddingBottom: 6,
            borderBottom: rule,
          }}
        >
          <Text style={{ ...bold, fontSize: 15 }}>DEVIS N° {numberOf(q)}</Text>
          <Text style={{ fontSize: 8 }}>
            Établi le {date(q.at)} · Valable jusqu’au {date(expiry.getTime())}
          </Text>
        </View>
        <View style={{ ...row, marginVertical: 8 }}>
          <View style={{ width: "53%" }}>
            {[
              ["Date de visite technique", visit],
              ["Votre contact", q.by],
              ["Lieu d’exécution", q.address],
              ["Délai d’exécution", "6 à 8 semaines après signature"],
              [
                "Durée du chantier",
                r.days.toLocaleString("fr-FR") +
                  " j · " +
                  q.input.crew +
                  " poseur(s)",
              ],
            ].map(([key, value]) => (
              <View key={key} style={{ ...row, marginBottom: 3 }}>
                <Text style={{ width: "38%" }}>{key}</Text>
                <Text style={{ ...bold, width: "62%" }}>{value}</Text>
              </View>
            ))}
          </View>
          <View
            style={{
              width: "44%",
              borderLeft: "1 solid " + orange,
              paddingLeft: 11,
            }}
          >
            <Text style={label}>CLIENT</Text>
            <Text style={{ ...bold, fontSize: 12 }}>{q.client}</Text>
            <Text>{q.address}</Text>
            <Text>
              {q.phone} · {q.contact}
            </Text>
          </View>
        </View>
        <Text style={{ marginBottom: 9 }}>
          <Text style={label}>Nature des travaux : </Text>Fourniture et pose de
          menuiseries{q.input.remove ? " avec dépose" : ""}. {q.input.options}
        </Text>
        <View
          style={{
            ...row,
            backgroundColor: ink,
            color: "white",
            padding: 5,
            fontSize: 8,
            ...bold,
          }}
        >
          {cells(header)}
        </View>
        {items.map((group, g) =>
          group.map((v, i) => {
            const qty =
              v.quantity ??
              (g === 1
                ? Number(v.name.split(" · ")[1].split(" ")[0].replace(",", "."))
                : Number(v.name.match(/m[l]? × (\d+)/)?.[1] ?? 1));
            const pic = v.photo ? photos.get(v.photo) : drawings.get(v.name);
            return (
              <View key={g + "-" + i} wrap={false}>
                {!i && (
                  <Text
                    style={{
                      ...label,
                      padding: 4,
                      backgroundColor: "#ffeedc",
                      marginBottom: 0,
                    }}
                  >
                    {groups[g]}
                  </Text>
                )}
                <View
                  style={{
                    ...row,
                    borderBottom: rule,
                    padding: 5,
                    fontSize: 8.2,
                  }}
                >
                  <View
                    style={{
                      width: widths[0],
                      flexDirection: "row",
                      paddingRight: 4,
                    }}
                  >
                    {pic && (
                      <PdfImage
                        src={pic}
                        style={{
                          width: 32,
                          height: 32,
                          objectFit: "contain",
                          marginRight: 5,
                        }}
                      />
                    )}
                    <Text style={{ flex: 1 }}>
                      <Text style={bold}>
                        {v.name
                          .split(" · ")[0]
                          .replace("→ chantier", "vers le chantier")}
                      </Text>
                      {"\n"}
                      {v.detail || v.name.split(" · ").slice(1).join(" · ")}
                    </Text>
                  </View>
                  {cells([
                    "",
                    g === 0 ? "u" : g === 1 ? "h" : "forfait",
                    qty.toLocaleString("fr-FR"),
                    qty ? fmt(Math.round(v.amount / qty)) : "-",
                    fmt(v.amount),
                    v.tax
                      ? v.tax.toLocaleString("fr-FR") + " %"
                      : r.taxes.length === 1
                        ? r.taxes[0].rate.toLocaleString("fr-FR") + " %"
                        : "Prorata",
                  ]).slice(1)}
                </View>
              </View>
            );
          }),
        )}
      </Page>
      <Page size="A4" style={page}>
        {title("Récapitulatif et conditions")}
        <Text>
          <Text style={bold}>Taux horaire de main-d’œuvre : </Text>
          {fmt(q.params.taux_horaire * 100)} HT
          {r.taxes
            .map(
              (t) =>
                " · " +
                fmt(Math.round(q.params.taux_horaire * (100 + t.rate))) +
                " TTC à " +
                t.rate.toLocaleString("fr-FR") +
                " %",
            )
            .join("")}
        </Text>
        <Text style={{ marginVertical: 6 }}>
          <Text style={bold}>Décompte du temps : </Text>temps estimé forfaitaire
          de {r.hours.toLocaleString("fr-FR")} h. Aucun temps supplémentaire ne
          sera facturé sans avenant signé par le client.
        </Text>
        <View style={row}>
          <View style={{ ...box, backgroundColor: "#f6f5f3", borderWidth: 0 }}>
            <Text style={label}>CONDITIONS DE RÈGLEMENT</Text>
            <Text>
              Acompte de 30 % à la commande, soit{" "}
              <Text style={bold}>{fmt(Math.round(r.total * 0.3))}</Text>, solde
              à réception des travaux.
            </Text>
            <Text style={{ marginVertical: 6 }}>
              Paiement par virement ou chèque. Aucun paiement ne peut être
              demandé avant 7 jours si le contrat est signé hors établissement.
            </Text>
            <Text>
              Pénalités de retard : 3 fois le taux d’intérêt légal. Pas
              d’escompte pour paiement anticipé.
            </Text>
          </View>
          <View style={{ width: "48%" }}>
            {totalRows.map(([name, value], i) => (
              <View
                key={name}
                style={{
                  ...row,
                  padding: 5,
                  borderBottom: rule,
                  ...(i === totalRows.length - 1
                    ? {
                        backgroundColor: ink,
                        color: "white",
                        fontSize: 12,
                        ...bold,
                      }
                    : {}),
                }}
              >
                <Text>{name}</Text>
                <Text style={bold}>{fmt(value)}</Text>
              </View>
            ))}
          </View>
        </View>
        {r.pending && (
          <Text style={{ marginTop: 8, ...bold }}>
            Prix indicatif, sous réserve de confirmation fournisseur. En cas
            d’écart significatif sur le montant total après confirmation
            fournisseur, un devis révisé vous sera soumis avant toute commande.
          </Text>
        )}
        <View
          style={{
            marginVertical: 10,
            padding: 10,
            border: "1 solid " + orange,
          }}
        >
          <Text style={label}>
            RACCORDEMENTS NON COMPRIS — PÉRIMÈTRE DE NOTRE INTERVENTION
          </Text>
          <Text>
            Les Ateliers Michel fournissent et posent uniquement les menuiseries
            chiffrées. Les raccordements de plomberie, gaz, électricité,
            domotique ou réseaux sont à réaliser par un professionnel qualifié
            choisi par le client.
          </Text>
        </View>
        <View style={row}>
          <View style={box}>
            <Text style={label}>COMPRIS DANS LE PRIX</Text>
            <Text>
              • Fourniture et pose des menuiseries listées{"\n"}• Calfeutrement,
              réglages et nettoyage de fin de chantier{"\n"}• Protection des
              sols et du mobilier
              {q.input.remove
                ? "\n• Dépose et évacuation des anciennes menuiseries"
                : ""}
            </Text>
          </View>
          <View style={box}>
            <Text style={label}>Non compris</Text>
            <Text>
              • Raccordements électriques, plomberie et réseaux{"\n"}• Peinture,
              plâtrerie et reprise de maçonnerie{"\n"}• Démarches
              administratives{"\n"}• Toute prestation non décrite dans ce devis
            </Text>
          </View>
        </View>
        <Text style={{ ...label, marginTop: 12 }}>
          INFORMATIONS COMPLÉMENTAIRES
        </Text>
        <Text>
          Cotes : les dimensions sont issues du relevé et seront confirmées par
          un métré définitif avant fabrication. Visuels indicatifs.
        </Text>
        {r.taxes.some((t) => t.rate < 20) && (
          <Text>
            TVA réduite sous réserve des conditions d’éligibilité du logement et
            des travaux (art. 278-0 bis A et 279-0 bis du CGI). Attestation en
            page suivante.
          </Text>
        )}
        <Text>
          Garanties : parfait achèvement (1 an), bon fonctionnement (2 ans),
          garantie décennale (10 ans) selon les travaux. Assurance décennale :{" "}
          {q.company?.insurance ?? "attestation à fournir avant signature."}
        </Text>
        <Text>
          Déchets : tri et évacuation des déchets de chantier vers la filière
          REP PMCB.
        </Text>
        <Text>
          Médiateur de la consommation :{" "}
          {q.company?.mediator ?? "coordonnées à compléter avant signature."}
        </Text>
      </Page>
      <Page size="A4" style={page}>
        {title("Acceptation")}
        <View style={{ border: rule, padding: 10, minHeight: 108 }}>
          <Text style={label}>CONSERVATION DES PIÈCES REMPLACÉES</Text>
          <Text>
            Souhaitez-vous conserver les pièces remplacées ? [ ] OUI [ ] NON
          </Text>
          <Text>
            Signature du consommateur précédée de la mention manuscrite « Lu et
            approuvé »
          </Text>
          <Text style={{ marginTop: 32, borderTop: rule, fontSize: 7 }}>
            Modèle-type de l’annexe 2 de l’arrêté du 24 janvier 2017.
          </Text>
        </View>
        <View
          style={{
            border: rule,
            padding: 10,
            marginVertical: 10,
            minHeight: 89,
          }}
        >
          <Text style={label}>Attestation de TVA réduite · 5,5 % / 10 %</Text>
          <Text>
            {r.taxes.some((t) => t.rate < 20)
              ? "Je soussigné(e) __________________ certifie, en qualité de preneur, que les travaux éligibles portent sur des locaux à usage d’habitation achevés depuis plus de deux ans, ne concourent pas à la production d’un immeuble neuf et n’augmentent pas la surface de plancher de plus de 10 %. Document à conserver en double exemplaire pendant 5 ans."
              : "Sans objet pour ce devis au taux normal."}
          </Text>
        </View>
        <View style={{ border: "1 solid " + ink, padding: 12, minHeight: 104 }}>
          <Text style={label}>BON POUR ACCORD</Text>
          <View style={row}>
            <Text style={{ width: "48%" }}>
              Devis reçu avant l’exécution des travaux. Mention manuscrite « Bon
              pour accord » :
            </Text>
            <Text style={{ width: "48%" }}>
              Fait à ______________, le ___/___/______{"\n"}Signature du client
            </Text>
          </View>
        </View>
        <Text style={{ marginVertical: 10, borderTop: rule, paddingTop: 6 }}>
          Droit de rétractation : pour les contrats à distance ou hors
          établissement éligibles, le client dispose de 14 jours pour se
          rétracter sans motif ni pénalité (art. L221-18 du Code de la
          consommation). Les biens personnalisés peuvent être exclus.
        </Text>
        <Text>
          <Text style={bold}>Formulaire de rétractation</Text> — À l’attention
          des Ateliers Michel, {q.params.adresse_depart}. Je vous notifie ma
          rétractation du contrat relatif au devis {numberOf(q)}. Commandé le
          __________ Reçu le __________ Nom et adresse
          __________________________ Date et signature __________________
        </Text>
        <Text style={{ fontSize: 7, textAlign: "center", marginTop: 10 }}>
          Les Ateliers Michel · {numberOf(q)}
        </Text>
      </Page>
    </Document>,
  );
  // Numéroter les pages réellement produites, y compris les débordements.
  const doc = await PDFDocument.load(buffer);
  const pages = doc.getPages();
  pages.forEach((page, i) => {
    page.drawLine({
      start: { x: 37, y: 34 },
      end: { x: 558, y: 34 },
      thickness: 0.6,
      color: rgb(0.86, 0.85, 0.82),
    });
    page.drawText("Page " + (i + 1) + " sur " + pages.length, {
      x: 508,
      y: 23,
      size: 7,
      color: rgb(0.95, 0.48, 0),
    });
    page.drawText(
      "Les Ateliers Michel · SIRET " +
        (q.company?.siret ?? "à compléter") +
        " · " +
        numberOf(q) +
        "   /   Version " +
        q.version,
      { x: 38, y: 23, size: 7 },
    );
  });
  return Buffer.from(await doc.save());
}
