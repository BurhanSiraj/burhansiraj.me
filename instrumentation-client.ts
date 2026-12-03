import posthog from "posthog-js";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
const hostname = window.location.hostname;

if (
  process.env.NODE_ENV === "production" &&
  (hostname === "burhansiraj.me" || hostname === "www.burhansiraj.me") &&
  !/^\/analytics(?:\/|$)/.test(window.location.pathname) &&
  token &&
  (host === "https://eu.i.posthog.com" || host === "https://us.i.posthog.com")
) {
  posthog.init(token, {
    api_host: host,
    defaults: "2026-08-30",
    cookieless_mode: "always",
    person_profiles: "never",
    capture_pageview: "history_change",
    capture_pageleave: true,
    autocapture: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_performance: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_capture_url_hashes: true,
  });
}
