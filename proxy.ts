import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

export function proxy(request: NextRequest) {
  const password = process.env.ANALYTICS_DASHBOARD_PASSWORD;
  if (!password || password.length < 24) {
    return new NextResponse("Analytics dashboard sign-in is not configured.", {
      status: 503,
      headers: privateHeaders,
    });
  }

  const authorization = request.headers.get("authorization") ?? "";
  const expected = `Basic ${Buffer.from(`burhan:${password}`).toString("base64")}`;
  const digest = (value: string) => createHash("sha256").update(value).digest();

  if (!timingSafeEqual(digest(authorization), digest(expected))) {
    return new NextResponse("Sign in to view portfolio analytics.", {
      status: 401,
      headers: {
        ...privateHeaders,
        "WWW-Authenticate": 'Basic realm="Portfolio analytics", charset="UTF-8"',
      },
    });
  }

  const response = NextResponse.next();
  for (const [name, value] of Object.entries(privateHeaders)) {
    response.headers.set(name, value);
  }
  return response;
}

export const config = { matcher: "/analytics/:path*" };
