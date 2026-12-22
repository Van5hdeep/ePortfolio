/** Bengaluru weather for the Windows version. Data: Open-Meteo (CC BY 4.0). Cached for 15 minutes at the edge. */
const URL_ = "https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.59&timezone=Asia%2FKolkata&forecast_days=2&current=temperature_2m,weather_code,is_day&hourly=temperature_2m";

export async function GET() {
  try {
    const r = await fetch(URL_, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    const now: string = d.current.time.slice(0, 13);
    const from = (d.hourly.time as string[]).findIndex((t) => t.startsWith(now));
    if (from < 0 || typeof d.current.temperature_2m !== "number") throw new Error("unexpected data");
    const hours = [1, 2, 3, 4].map((n) => ({ at: d.hourly.time[from + n].slice(11, 16), temp: Math.round(d.hourly.temperature_2m[from + n]) }));
    return Response.json(
      { temp: Math.round(d.current.temperature_2m), code: d.current.weather_code, day: !!d.current.is_day, hours },
      { headers: { "Cache-Control": "public, max-age=300, s-maxage=900, stale-while-revalidate=900" } },
    );
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
