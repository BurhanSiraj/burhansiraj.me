import type { Metadata } from "next";
import { projects } from "@/data/projects";
import { loadAnalytics, ranges } from "./data";

export const metadata: Metadata = {
  title: "Portfolio Analytics | Burhan Siraj",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("en");
const shortDate = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const panel = "rounded-xl border border-slate-200 bg-white p-5";
const actionLabels: Record<string, string> = {
  project_link_clicked: "Project link clicks",
  contact_clicked: "Contact clicks",
  profile_link_clicked: "Profile link clicks",
  resume_print_clicked: "Résumé print clicks",
};

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <section className={panel}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {rows.length ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {rows.map(([label, count]) => (
            <li key={label} className="flex items-baseline justify-between gap-4 py-2.5">
              <span className="min-w-0 break-words text-slate-700">{label}</span>
              <span className="shrink-0 font-semibold tabular-nums">{number.format(count)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-slate-600">No activity in this period.</p>}
    </section>
  );
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string | string[] }>;
}) {
  const requested = (await searchParams).days;
  const days = ranges.find((range) => String(range) === requested) ?? 30;
  const data = await loadAnalytics(days);

  return (
    <main className="!max-w-6xl text-slate-950">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <a className="text-sm font-semibold text-blue-700 hover:underline" href="/">Burhan Siraj</a>
          <h1 className="mt-1 text-4xl font-bold tracking-tight">Portfolio analytics</h1>
          <p className="mt-1 text-slate-600">Traffic sources and visitor activity · Pakistan time</p>
        </div>
        <nav aria-label="Reporting period" className="flex rounded-lg border border-slate-200 bg-white p-1">
          {ranges.map((range) => (
            <a
              key={range}
              href={`/analytics?days=${range}`}
              aria-current={range === days ? "page" : undefined}
              className={`rounded-md px-3 py-2 text-sm font-semibold ${range === days ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
            >
              {range} days
            </a>
          ))}
        </nav>
      </header>

      {data.status === "ready" ? <Dashboard data={data} /> : (
        <section className={panel} role="status">
          <h2 className="text-lg font-semibold">
            {data.status === "unconfigured" ? "Connect your PostHog project" : "Analytics temporarily unavailable"}
          </h2>
          <p className="mt-2 text-slate-600">
            {data.status === "unconfigured"
              ? "Set the PostHog project ID and a server-side API key with query access, then deploy again."
              : "The PostHog query failed. Refresh to retry."}
          </p>
        </section>
      )}
    </main>
  );
}

function Dashboard({ data }: { data: Extract<Awaited<ReturnType<typeof loadAnalytics>>, { status: "ready" }> }) {
  const views = data.daily.reduce((total, row) => total + row.views, 0);
  const visitors = data.daily.reduce((total, row) => total + row.visitors, 0);
  const clicks = data.actions.reduce((total, [, count]) => total + count, 0);
  const peak = Math.max(1, ...data.daily.map((row) => row.views));

  return (
    <div className="space-y-5">
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ["Pageviews", views],
          ["Estimated visitor-days", visitors],
          ["Tracked clicks", clicks],
        ].map(([label, value]) => (
          <div key={label} className={panel}>
            <dt className="text-sm font-semibold text-slate-600">{label}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums">{number.format(Number(value))}</dd>
          </div>
        ))}
      </dl>
      <section className={panel}>
        <h2 className="text-lg font-semibold">Daily pageviews</h2>
        <div className="mt-5 flex h-36 items-end gap-px border-b border-slate-200 sm:gap-1" aria-hidden="true">
          {data.daily.map(({ date, views }) => (
            <div
              key={date}
              title={`${shortDate.format(new Date(date))} · ${number.format(views)} views`}
              className="min-w-0 flex-1 rounded-t-sm bg-blue-600 hover:bg-blue-800"
              style={{ height: `${views ? Math.max(3, views / peak * 100) : 0}%` }}
            />
          ))}
        </div>
        <details className="mt-3 text-sm text-slate-700">
          <summary className="cursor-pointer font-semibold">Daily values</summary>
          <table className="mt-2 w-full text-left">
            <thead><tr><th scope="col">Date</th><th scope="col">Pageviews</th><th scope="col">Est. visitors</th></tr></thead>
            <tbody>
              {data.daily.map(({ date, views, visitors }) => (
                <tr key={date} className="border-t border-slate-100">
                  <th scope="row" className="py-1 font-normal">{shortDate.format(new Date(date))}</th>
                  <td>{number.format(views)}</td><td>{number.format(visitors)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
      <div className="grid gap-5 md:grid-cols-3">
        <Breakdown title="Traffic sources" rows={data.sources} />
        <Breakdown title="Visitor actions" rows={data.actions.map(([event, count]) => [actionLabels[event] ?? event, count])} />
        <Breakdown title="Project clicks" rows={data.projects.map(([id, count]) => [projects.find((project) => project.id === id)?.title ?? id, count])} />
      </div>
      <p className="text-sm text-slate-600">Visitor-days add up daily visitor estimates. Someone returning on a different day can count again.</p>
    </div>
  );
}
