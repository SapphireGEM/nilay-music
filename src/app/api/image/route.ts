import { NextRequest, NextResponse } from 'next/server';

const ALLOWED_HOSTS = [
  'yt3.googleusercontent.com',
  'lh3.googleusercontent.com',
  'i.ytimg.com',
  'c.saavncdn.com',
  'is1-ssl.mzstatic.com',
  'tracks.monochrome.st',
];

function isAllowedImageUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return (
      u.protocol === 'https:' &&
      ALLOWED_HOSTS.some(
        (h) => u.hostname === h || u.hostname.endsWith(`.${h}`)
      )
    );
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get('url')?.trim();
  if (!rawUrl || !isAllowedImageUrl(rawUrl)) {
    return new NextResponse(null, { status: 400 });
  }

  try {
    const res = await fetch(rawUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
      },
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      return new NextResponse(null, { status: res.status });
    }

    const ct = res.headers.get('content-type') || 'image/jpeg';
    return new NextResponse(res.body, {
      status: 200,
      headers: {
        'Content-Type': ct,
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}
