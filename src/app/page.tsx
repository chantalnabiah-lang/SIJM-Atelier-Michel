import Home from "./home";
export const dynamic = "force-dynamic";
export default function Page() {
  return <Home demo={process.env.DEMO_MODE === "true"} />;
}
