import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

/** What a brand made in its AI studio, as the shopper feed shows it. */
export interface FeedMediaItem {
  id: string;
  /** reel: a stitched promo reel; clip: a motion video of one piece; shoot: a piece rendered on a model. */
  kind: 'reel' | 'clip' | 'shoot';
  mediaType: 'video' | 'image';
  url: string;
  poster?: string;
  aspectRatio: string;
  title: string;
  /** On an AI model or a studio photo tool (a shoot only). */
  onModel?: boolean;
  at: string;
  brand: { id: string; name: string; slug: string; logoUrl: string | null; isVerified: boolean };
  /** The catalog piece it shows, when it is live. */
  piece?: { id: string; title: string; price: number; image: string };
}

const BRAND = { select: { id: true, name: true, slug: true, logoUrl: true, isVerified: true } } as const;
/** Only approved, live brands are ever shown to shoppers. */
const LIVE_BRAND = { brand: { isDeleted: false, status: 'ACTIVE' } } as const;

/**
 * The media half of the shopper feed: finished reels, motion clips and model shoots from live brands,
 * newest first, leaving out any the brand switched off for the Feed (showInFeed, on by default).
 * Paged by time: `before` is the previous page's `nextCursor`.
 */
@Injectable()
export class MediaFeedService {
  constructor(private readonly prisma: PrismaService) {}

  async list(opts: { before?: string; limit?: number; brandId?: string }) {
    const limit = Math.min(Math.max(opts.limit ?? 12, 1), 40);
    const before = opts.before && !Number.isNaN(Date.parse(opts.before)) ? new Date(opts.before) : undefined;
    const when = before ? { createdAt: { lt: before } } : {};
    const brand = opts.brandId ? { brandId: opts.brandId } : {};
    const order = { createdAt: 'desc' as const };

    const [reels, clips, shoots] = await Promise.all([
      this.prisma.brandReel.findMany({ where: { ...LIVE_BRAND, ...brand, ...when, status: 'READY', videoUrl: { not: null }, showInFeed: true }, orderBy: order, take: limit + 1, include: { brand: BRAND, shots: { take: 1, orderBy: { position: 'asc' }, select: { sourceImageUrl: true, garmentId: true } } } }),
      this.prisma.brandVideo.findMany({ where: { ...LIVE_BRAND, ...brand, ...when, status: 'READY', videoUrl: { not: null }, showInFeed: true }, orderBy: order, take: limit + 1, include: { brand: BRAND } }),
      this.prisma.brandModelShot.findMany({ where: { ...LIVE_BRAND, ...brand, ...when, showInFeed: true }, orderBy: order, take: limit + 1, include: { brand: BRAND } }),
    ]);

    const items: (FeedMediaItem & { garmentId: string | null })[] = [
      ...reels.map((r) => ({
        id: `reel:${r.id}`,
        kind: 'reel' as const,
        mediaType: 'video' as const,
        url: r.videoUrl!,
        poster: r.shots[0]?.sourceImageUrl,
        aspectRatio: r.aspectRatio,
        title: r.title,
        at: r.createdAt.toISOString(),
        brand: r.brand,
        garmentId: r.shots[0]?.garmentId ?? null,
      })),
      ...clips.map((c) => ({
        id: `clip:${c.id}`,
        kind: 'clip' as const,
        mediaType: 'video' as const,
        url: c.videoUrl!,
        poster: c.sourceImageUrl,
        aspectRatio: c.aspectRatio,
        title: 'Motion clip',
        at: c.createdAt.toISOString(),
        brand: c.brand,
        garmentId: c.garmentId,
      })),
      ...shoots.map((s) => ({
        id: `shoot:${s.id}`,
        kind: 'shoot' as const,
        mediaType: 'image' as const,
        url: s.imageUrl,
        aspectRatio: '4:5',
        title: s.modelId.startsWith('tool:') ? 'Studio photo' : 'Model shoot',
        onModel: !s.modelId.startsWith('tool:'),
        at: s.createdAt.toISOString(),
        brand: s.brand,
        garmentId: s.garmentId,
      })),
    ];

    items.sort((a, b) => b.at.localeCompare(a.at));
    const page = items.slice(0, limit);
    // Another page exists if any source had more than a page, or the merge left rows over.
    const more = items.length > limit || reels.length > limit || clips.length > limit || shoots.length > limit;

    // The piece each item shows, only while it is live in the brand's catalog.
    const ids = [...new Set(page.map((i) => i.garmentId).filter((v): v is string => Boolean(v)))];
    const pieces = ids.length
      ? await this.prisma.brandProduct.findMany({ where: { id: { in: ids }, status: 'PUBLISHED', ...LIVE_BRAND }, select: { id: true, title: true, price: true, images: true } })
      : [];
    const byId = new Map(pieces.map((p) => [p.id, p]));

    const out: FeedMediaItem[] = page.map(({ garmentId, ...item }) => {
      const p = garmentId ? byId.get(garmentId) : undefined;
      return p ? { ...item, piece: { id: p.id, title: p.title, price: Math.round(p.price), image: p.images[0] ?? '' } } : item;
    });
    return { items: out, nextCursor: more && page.length ? page[page.length - 1].at : null };
  }
}
