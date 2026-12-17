import { z } from "zod";
export interface RoutingProvider {
  route(
    from: string,
    to: string,
  ): Promise<{ km: number; minutes: number; from: string; to: string }>;
}
const point = z.object({
  geometry: z.object({
    coordinates: z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-90).max(90),
    ]),
  }),
  properties: z.object({ label: z.string().min(1) }),
});
export class OpenRouteService implements RoutingProvider {
  constructor(
    private key: string,
    private request: typeof fetch = fetch,
  ) {}
  async route(from: string, to: string) {
    const signal = AbortSignal.timeout(9000);
    const call = async (path: string, body?: string) => {
      const response = await this.request(
        "https://api.openrouteservice.org/" + path,
        {
          method: body ? "POST" : "GET",
          body,
          signal,
          redirect: "error",
          cache: "no-store",
          headers: {
            Authorization: this.key,
            "Content-Type": "application/json",
          },
        },
      );
      if (!response.ok) throw Error("Service indisponible");
      return response.json();
    };
    const [a, b] = await Promise.all(
      [from, to].map(async (text) =>
        point.parse(
          (
            await call(
              "geocode/search?" +
                new URLSearchParams({
                  text,
                  "boundary.country": "FR",
                  size: "1",
                }),
            )
          ).features[0],
        ),
      ),
    );
    const result = await call(
      "v2/directions/driving-car",
      JSON.stringify({
        coordinates: [a.geometry.coordinates, b.geometry.coordinates],
        instructions: false,
      }),
    );
    const summary = z
      .object({
        duration: z.number().positive().max(43200),
        distance: z.number().positive().max(1500000),
      })
      .parse(result.routes[0].summary);
    return {
      km: Math.ceil(summary.distance / 100) / 10,
      minutes: Math.ceil(summary.duration / 60),
      from: a.properties.label,
      to: b.properties.label,
    };
  }
}
