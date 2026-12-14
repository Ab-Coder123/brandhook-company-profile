import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const PDF_UPSTREAM_URL =
  "https://github.com/Ab-Coder123/brandhook-company-profile/releases/download/v1.0.0/Company_Profile_Linearized.pdf";

const KNOWN_TOTAL_BYTES = "137037968";

// Keep every streamed chunk <= 1.5 MB so Vercel Serverless never hits payload limits
const MAX_CHUNK_BYTES = 1572864;

function baseCorsHeaders(): Record<string, string> {
  return {
    "Accept-Ranges": "bytes",
    "Content-Type": "application/pdf",
    "Cache-Control": "public, max-age=86400, s-maxage=86400",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "Accept-Ranges, Content-Range, Content-Length",
  };
}

export async function HEAD() {
  const res = await fetch(PDF_UPSTREAM_URL, {
    method: "HEAD",
    redirect: "follow",
  });
  const headers = baseCorsHeaders();
  const len = res.headers.get("content-length") || KNOWN_TOTAL_BYTES;
  headers["Content-Length"] = len;
  return new NextResponse(null, { status: 200, headers });
}

export async function GET(req: NextRequest) {
  const rangeHeader = req.headers.get("range");
  if (!rangeHeader) {
    return NextResponse.redirect(PDF_UPSTREAM_URL, { status: 307 });
  }

  const match = /^bytes=(\d+)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) {
    return NextResponse.json({ error: "Invalid Range header" }, { status: 416 });
  }

  const start = Number.parseInt(match[1], 10);
  const requestedEnd = match[2] ? Number.parseInt(match[2], 10) : start + MAX_CHUNK_BYTES - 1;
  const end = Math.min(requestedEnd, start + MAX_CHUNK_BYTES - 1);

  const upstream = await fetch(PDF_UPSTREAM_URL, {
    method: "GET",
    headers: { Range: `bytes=${start}-${end}` },
    redirect: "follow",
  });

  if (!upstream.ok && upstream.status !== 206) {
    return new NextResponse(`Upstream error (${upstream.status})`, {
      status: upstream.status,
    });
  }

  const headers = baseCorsHeaders();
  const contentRange = upstream.headers.get("content-range");
  const contentLength = upstream.headers.get("content-length");
  if (contentRange) headers["Content-Range"] = contentRange;
  if (contentLength) headers["Content-Length"] = contentLength;

  const buf = await upstream.arrayBuffer();
  return new NextResponse(buf, {
    status: upstream.status === 206 ? 206 : 200,
    headers,
  });
}
