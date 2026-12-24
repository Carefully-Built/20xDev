import { isValidSignature, SIGNATURE_HEADER_NAME } from '@sanity/webhook';
import { revalidateTag } from 'next/cache';
import { type NextRequest, NextResponse } from 'next/server';

interface WebhookBody {
  _type: string;
  slug?: { current: string };
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const secret = process.env.SANITY_REVALIDATE_SECRET;
    const signature = req.headers.get(SIGNATURE_HEADER_NAME);
    const rawBody = await req.text();

    // A missing secret is a refusal, never a pass: the route sits outside the
    // session gate, so the signature is its only protection.
    if (!secret || !signature || !(await isValidSignature(rawBody, signature, secret))) {
      return new NextResponse('Invalid signature', { status: 401 });
    }

    const body = JSON.parse(rawBody) as Partial<WebhookBody> | null;

    if (!body?._type) {
      return new NextResponse('Bad request', { status: 400 });
    }

    switch (body._type) {
      case 'post':
        revalidateTag('posts', 'max');
        if (body.slug?.current) {
          revalidateTag(`post-${body.slug.current}`, 'max');
        }
        break;
      case 'category':
        revalidateTag('categories', 'max');
        if (body.slug?.current) {
          revalidateTag(`category-${body.slug.current}`, 'max');
        }
        break;
      case 'author':
        revalidateTag('posts', 'max');
        break;
      default:
        break;
    }

    return NextResponse.json({ revalidated: true, now: Date.now() });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return new NextResponse(message, { status: 500 });
  }
}
