import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const RESOURCE =
  "https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69";

export async function GET(_request: NextRequest) {
  const key = process.env.DATA_GOV_API_KEY;
  if (!key) {
    return Response.json(
      { ok: false, reason: "DATA_GOV_API_KEY is not set" },
      { status: 500 },
    );
  }

  const url = new URL(RESOURCE);
  url.searchParams.set("api-key", key);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "2");
  url.searchParams.set("filters[state]", "Madhya Pradesh");

  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const text = await res.text();
    type DataGovResponse = {
      status?: string;
      total?: number;
      records?: unknown[];
      message?: string;
    };
    let data: DataGovResponse | null = null;
    try {
      data = JSON.parse(text) as DataGovResponse;
    } catch {
      data = null;
    }

    return Response.json(
      {
        ok: res.ok && data?.status === "ok",
        httpStatus: res.status,
        apiStatus: data?.status ?? null,
        total: data?.total ?? null,
        records: Array.isArray(data?.records) ? data.records.length : null,
        contentType: res.headers.get("content-type"),
        bodyStart: data ? undefined : text.slice(0, 200),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return Response.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 502 },
    );
  }
}
