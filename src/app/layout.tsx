import "./style.css";
export const metadata = {
  title: "Les Ateliers Michel · Espace commercial",
  manifest: "/manifest.webmanifest",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
