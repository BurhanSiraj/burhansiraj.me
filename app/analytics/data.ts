export const ranges = [7, 30, 90] as const;
export type Range = (typeof ranges)[number];

type Row = [string, number];
type TrafficRow = [string, number, number];

export async function loadAnalytics(days: Range) {
  const projectId = process.env.POSTHOG_PROJECT_ID;
  const key = process.env.POSTHOG_PERSONAL_API_KEY;
  const ingestHost = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  const region = ingestHost === "https://eu.i.posthog.com" ? "eu" : "us";
  if (!projectId || !/^\d+$/.test(projectId) || !key) {
    return { status: "unconfigured" } as const;
  }

  const endpoint = `https://${region}.posthog.com/api/projects/${projectId}/query/`;
  const timezone = "Asia/Karachi";
  const dateParts = new Intl.DateTimeFormat("en", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const [year, month, day] = ["year", "month", "day"].map((type) =>
    Number(dateParts.find((part) => part.type === type)?.value),
  );
  const dates = Array.from({ length: days }, (_, index) =>
    new Date(Date.UTC(year, month - 1, day - days + 1 + index)).toISOString().slice(0, 10),
  );
  const period = `timestamp >= toDateTime('${dates[0]} 00:00:00', '${timezone}')
    AND properties.$host IN ('burhansiraj.me', 'www.burhansiraj.me')`;
  const pageviews = `FROM events WHERE ${period} AND event = '$pageview'`;

  async function query<T extends Row | TrafficRow>(name: string, sql: string) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name, query: { kind: "HogQLQuery", query: sql } }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error(`PostHog Query API HTTP ${response.status}`);
    const data = await response.json() as { results?: T[] };
    if (!Array.isArray(data.results)) throw new Error("PostHog query returned no results array");
    return data.results;
  }

  try {
    const [traffic, sources, actions, projects] = await Promise.all([
      query<TrafficRow>("Portfolio daily traffic", `SELECT
        formatDateTime(timestamp, '%Y-%m-%d', '${timezone}') AS day,
        count(), uniqExact(distinct_id)
        ${pageviews} GROUP BY day ORDER BY day`),
      query<Row>("Portfolio traffic sources", `SELECT
        coalesce(nullIf(properties.utm_source, ''), nullIf(nullIf(properties.$referring_domain, ''), '$direct'), 'Direct / unknown') AS source,
        count() AS views ${pageviews} GROUP BY source ORDER BY views DESC LIMIT 10`),
      query<Row>("Portfolio actions", `SELECT event, count() AS clicks FROM events
        WHERE ${period} AND event IN ('project_link_clicked', 'contact_clicked', 'profile_link_clicked', 'resume_print_clicked')
        GROUP BY event ORDER BY clicks DESC`),
      query<Row>("Portfolio project clicks", `SELECT properties.project_id AS project, count() AS clicks FROM events
        WHERE ${period} AND event = 'project_link_clicked' AND notEmpty(properties.project_id)
        GROUP BY project ORDER BY clicks DESC LIMIT 10`),
    ]);
    const byDate = new Map(traffic.map(([date, views, visitors]) => [date, { views, visitors }]));
    const daily = dates.map((date) => ({ date, ...(byDate.get(date) ?? { views: 0, visitors: 0 }) }));
    return { status: "ready", daily, sources, actions, projects } as const;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "PostHog dashboard query failed");
    return { status: "unavailable" } as const;
  }
}
