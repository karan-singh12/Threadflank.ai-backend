import { stockState } from '../../Brand-panel/catalog/catalog-variants';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { BrandCatalogService, type PublicProduct } from '../../Brand-panel/catalog/brand-catalog.service';
import { candidatesFromBrand } from '../../Brand-panel/catalog/post-catalog';
import { BrandDropsService } from '../../Brand-panel/drops/brand-drops.service';
import { BrandBiddingService } from '../../Brand-panel/bidding/brand-bidding.service';
import { PUBLIC_BRAND_SELECT, toPublicBrand } from '../../Admin-panel/brands/public-brand';

@Injectable()
export class BrandShowcaseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogSvc: BrandCatalogService,
    private readonly dropsSvc: BrandDropsService,
    private readonly biddingSvc: BrandBiddingService,
  ) {}

  // A brand's catalog rows, or until it has any, the pieces its admin-added posts show.
  // Those aren't saved (npm run backfill:catalog does that) and have no Buy link
  private async productsFor(brand: { id: string; name: string; category: string | null; websiteUrl: string | null }, limit: number): Promise<PublicProduct[]> {
    const own = await this.catalogSvc.listPublic(brand.id, limit);
    if (own.length > 0) return own;
    const posts = await this.prisma.brandPost.findMany({
      where: { brandId: brand.id, isDeleted: false, status: 'PUBLISHED' },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { id: true, title: true, caption: true, images: true, category: true, taggedProducts: true, variants: true },
    });
    return candidatesFromBrand({ ...brand, posts })
      .candidates.slice(0, limit)
      .map((c) => ({
        id: `post:${c.sku}`,
        title: c.title,
        price: c.price,
        images: c.images,
        category: c.category,
        occasions: [],
        colors: c.colors,
        sizes: c.sizes,
        inStock: c.stock > 0,
        stockState: stockState(c.stock),
        variants: [],
        isDrapeReady: c.isDrapeReady,
        hasBuyLink: false,
        featured: false,
        newDrop: false,
        description: c.description ?? undefined,
        likesCount: 0,
        sharesCount: c.sharesCount,
      }));
  }

  // Anything but an approved live brand looks like it doesn't exist
  private async activeBrand(slug: string) {
    const brand = await this.prisma.brand.findFirst({ where: { slug, isDeleted: false, status: 'ACTIVE' }, select: PUBLIC_BRAND_SELECT });
    if (!brand) throw new NotFoundException('Brand not found');
    return brand;
  }

  // Every approved brand with a catalog preview and upcoming drops, in one call
  async all(userId?: string) {
    const brands = await this.prisma.brand.findMany({
      where: { isDeleted: false, status: 'ACTIVE' },
      select: PUBLIC_BRAND_SELECT,
      orderBy: { name: 'asc' },
      take: 40,
    });
    // Batched: one query for all pieces and one for drops, then the post fallback only for brands
    // with no pieces, a few at a time. Three queries per brand at once (~120) queued past the
    // pool's connect timeout and failed the page
    const ids = brands.map((b) => b.id);
    const [products, drops] = await Promise.all([this.catalogSvc.listPublicMany(ids, 12), this.dropsSvc.listPublicMany(ids, userId)]);
    const empty = brands.filter((b) => (products.get(b.id) ?? []).length === 0);
    for (let i = 0; i < empty.length; i += 2) {
      const chunk = empty.slice(i, i + 2);
      const fallbacks = await Promise.all(chunk.map((b) => this.productsFor(b, 12)));
      chunk.forEach((b, j) => products.set(b.id, fallbacks[j]));
    }
    return brands.map((brand) => ({
      brand: toPublicBrand(brand),
      products: products.get(brand.id) ?? [],
      drops: drops.get(brand.id) ?? [],
    }));
  }

  async catalog(slug: string) {
    const brand = await this.activeBrand(slug);
    return { brand: toPublicBrand(brand), products: await this.productsFor(brand, 200) };
  }

  async drops(slug: string, userId?: string) {
    const brand = await this.activeBrand(slug);
    return this.dropsSvc.listPublic(brand.id, userId);
  }

  joinWaitlist(dropId: string, userId: string) {
    return this.dropsSvc.joinWaitlist(dropId, userId);
  }

  leaveWaitlist(dropId: string, userId: string) {
    return this.dropsSvc.leaveWaitlist(dropId, userId);
  }

  click(productId: string, ref?: string) {
    return this.catalogSvc.recordPublicClick(productId, ref);
  }

  spotlight() {
    return this.biddingSvc.spotlight();
  }
}
