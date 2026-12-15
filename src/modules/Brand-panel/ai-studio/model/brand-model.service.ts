import { BadRequestException, Inject, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../../../prisma/prisma.service';
import { ImageProviderService } from '../../../../shared/image-provider/image-provider.service';
import { IStorageProvider, STORAGE_PROVIDER } from '../../../../shared/storage/storage.interface';
import { grantBrandCredits, spendBrandCredits } from '../../billing/brand-credits';
import { BrandCatalogService } from '../../catalog/brand-catalog.service';
import { asDataUri, loadSourceImage } from '../source-image';
import { CreateModelShotDto } from './brand-model.dto';
import {
  BACKDROP_PRESETS,
  FRAMING_PRESETS,
  MODEL_PRESETS,
  POSE_PRESETS,
  findBackdrop,
  findFraming,
  findModel,
  findPose,
} from './model-presets';
import { buildShootPrompt } from './model-prompt';
import { PHOTO_TOOL_COST, photoToolPrompt, TOOL_PREFIX, toolLabel } from './photo-tools';
import { CreateAvatarDto, PhotoToolDto } from './brand-model.dto';
import {
  AVATAR_AGES,
  AVATAR_GENDERS,
  AVATAR_HAIR,
  AVATAR_PREFIX,
  AVATAR_SKIN_TONES,
  MAX_AVATARS,
  describeAvatar,
  hairFits,
  portraitPrompt,
} from './avatars';

type AvatarRow = Awaited<ReturnType<PrismaService['brandAvatar']['findFirstOrThrow']>>;

/** Credits one model shot costs. Taken when it starts, given straight back if the engine fails. */
export const MODEL_SHOT_COST = 6;
/** Shots kept in a brand's gallery. */
const GALLERY_MAX = 120;
/** A single render; the engines usually answer well inside this. */
const RENDER_TIMEOUT_MS = 180_000;

type ShotRow = Awaited<ReturnType<PrismaService['brandModelShot']['findFirstOrThrow']>>;

/**
 * Model shoots for brands: a flat garment photo goes in, the piece worn by a model comes out.
 *
 * Unlike a motion video, an image render answers in one call, so a shoot is done inside the
 * request: credits are taken, the engine is asked, and the result is either stored as a READY row
 * or the credits are given back and the brand is told why. Nothing half-finished is ever left
 * behind for the panel to poll.
 */
@Injectable()
export class BrandModelService {
  private readonly logger = new Logger(BrandModelService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly catalog: BrandCatalogService,
    private readonly images: ImageProviderService,
    @Inject(STORAGE_PROVIDER) private readonly storage: IStorageProvider,
  ) {}

  /** The whole cast and set, for the panel to draw its pickers from. */
  presets() {
    return {
      models: MODEL_PRESETS,
      poses: POSE_PRESETS,
      backdrops: BACKDROP_PRESETS,
      framings: FRAMING_PRESETS,
      cost: MODEL_SHOT_COST,
      /** The choices a brand builds its own model from. */
      avatar: {
        genders: AVATAR_GENDERS,
        skinTones: AVATAR_SKIN_TONES,
        ages: AVATAR_AGES,
        hair: AVATAR_HAIR,
        max: MAX_AVATARS,
      },
    };
  }

  /**
   * Whether a shoot can run at all right now. The panel asks before it offers the button, so a
   * brand is told "not connected" instead of being charged and then failed.
   */
  status() {
    return { available: this.images.hasEngine(['gemini']), cost: MODEL_SHOT_COST };
  }

  async create(brandId: string, dto: CreateModelShotDto) {
    // The brand's own model when it names one, otherwise a studio body.
    const avatar = dto.avatarId ? await this.prisma.brandAvatar.findFirst({ where: { id: dto.avatarId, brandId } }) : null;
    if (dto.avatarId && !avatar) throw new NotFoundException('That model no longer exists.');
    const model = avatar ? { prompt: describeAvatar(avatar) } : findModel(dto.modelId ?? '');
    const pose = findPose(dto.poseId);
    const backdrop = findBackdrop(dto.backdropId);
    const framing = findFraming(dto.framingId ?? 'full');
    if (!model || !pose || !backdrop || !framing) throw new BadRequestException('Choose a model, a pose and a backdrop from the studio.');

    // The piece is the brand's own garment, or a photo it uploaded. Never a stand-in.
    const garment = dto.garmentId ? await this.catalog.findOne(brandId, dto.garmentId) : undefined;
    const sourceImageUrl = dto.customImageUrl?.trim() || garment?.images?.[0];
    if (!sourceImageUrl) throw new BadRequestException('Choose a garment that has a photo, or upload one, before shooting.');

    if (!this.images.hasEngine(['gemini'])) {
      throw new ServiceUnavailableException('Model shoots are not connected yet. No credits were charged.');
    }

    const source = await loadSourceImage(sourceImageUrl);
    // The model's portrait goes in as a second reference so the same face comes back every time.
    // A portrait that can no longer be read is skipped: the description still holds the look.
    const portrait = avatar?.portraitUrl ? await loadSourceImage(avatar.portraitUrl).catch(() => null) : null;
    const prompt = buildShootPrompt({
      model,
      pose,
      backdrop,
      framing,
      garment: garment ? { title: garment.title, category: garment.category, colors: garment.colors } : undefined,
      direction: dto.direction,
      identityReference: Boolean(portrait),
    });

    const remaining = await spendBrandCredits(this.prisma, brandId, MODEL_SHOT_COST);
    if (remaining === null) {
      throw new BadRequestException(`A model shot costs ${MODEL_SHOT_COST} AI credits. Buy a credit pack to keep shooting.`);
    }

    let imageUrl: string;
    let provider = 'unknown';
    let engineModel = 'unknown';
    try {
      const result = await this.withTimeout(
        this.images.generate({
          prompt,
          images: portrait ? [asDataUri(source), asDataUri(portrait)] : [asDataUri(source)],
          // A shoot has to read the garment photo, so it needs an engine that takes a reference image.
          engines: ['gemini'],
          aspectRatio: framing.id === 'detail' ? '1:1' : '3:4',
        }),
      );
      provider = result.provider;
      engineModel = result.model;
      imageUrl = await this.store(result.url, brandId);
    } catch (err) {
      await grantBrandCredits(this.prisma, brandId, MODEL_SHOT_COST);
      this.logger.warn(`Model shoot failed for brand ${brandId}: ${err}`);
      throw new ServiceUnavailableException(
        `The shoot could not be rendered: ${this.reason(err)} No credits were charged.`,
      );
    }

    const shot = await this.prisma.brandModelShot.create({
      data: {
        brandId,
        garmentId: garment?.id ?? null,
        modelId: avatar ? `${AVATAR_PREFIX}${avatar.id}` : (dto.modelId as string),
        poseId: pose.id,
        backdropId: backdrop.id,
        framingId: framing.id,
        direction: dto.direction?.trim() || null,
        prompt,
        sourceImageUrl,
        imageUrl,
        provider,
        model: engineModel,
        credits: MODEL_SHOT_COST,
      },
    });
    await this.trim(brandId);
    return { shot: this.toView(shot, avatar ? new Map([[avatar.id, avatar.name]]) : undefined), remainingCredits: remaining };
  }

  // ── The brand's own models ────────────────────────────────────────────────

  async listAvatars(brandId: string) {
    const rows = await this.prisma.brandAvatar.findMany({ where: { brandId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
    return rows.map((a) => this.avatarView(a));
  }

  /** Saving a model is free; rendering its portrait is charged like a shoot (and refunded if it fails). */
  async createAvatar(
    brandId: string,
    dto: CreateAvatarDto,
  ): Promise<{ avatar: ReturnType<BrandModelService['avatarView']>; remainingCredits: number | null; portraitError?: string }> {
    if (!hairFits(dto.hair, dto.gender)) throw new BadRequestException('Choose a hairstyle from the list for this model.');
    const count = await this.prisma.brandAvatar.count({ where: { brandId } });
    if (count >= MAX_AVATARS) throw new BadRequestException(`You can keep up to ${MAX_AVATARS} models. Delete one to make another.`);

    const avatar = await this.prisma.brandAvatar.create({
      data: {
        brandId,
        name: dto.name.trim().slice(0, 40),
        gender: dto.gender,
        bodyId: dto.bodyId,
        skinTone: dto.skinTone,
        ageRange: dto.ageRange,
        hair: dto.hair,
        notes: dto.notes?.trim() || null,
      },
    });
    if (!dto.renderPortrait) return { avatar: this.avatarView(avatar), remainingCredits: null };
    // The model is kept even if the portrait fails: the brand can try the render again.
    try {
      return await this.renderPortrait(brandId, avatar.id);
    } catch (err) {
      return { avatar: this.avatarView(avatar), remainingCredits: null, portraitError: err instanceof Error ? err.message : 'The portrait could not be rendered.' };
    }
  }

  /** Renders (or re-renders) the reference portrait every later shoot is matched to. */
  async renderPortrait(brandId: string, id: string) {
    const avatar = await this.prisma.brandAvatar.findFirst({ where: { id, brandId } });
    if (!avatar) throw new NotFoundException('Model not found.');
    if (!this.images.hasEngine(['gemini'])) throw new ServiceUnavailableException('Portraits are not connected yet. No credits were charged.');

    const remaining = await spendBrandCredits(this.prisma, brandId, MODEL_SHOT_COST);
    if (remaining === null) throw new BadRequestException(`A portrait costs ${MODEL_SHOT_COST} AI credits. Buy a credit pack to keep going.`);

    let portraitUrl: string;
    try {
      const result = await this.withTimeout(this.images.generate({ prompt: portraitPrompt(avatar), engines: ['gemini'], aspectRatio: '3:4' }));
      portraitUrl = await this.store(result.url, brandId);
    } catch (err) {
      await grantBrandCredits(this.prisma, brandId, MODEL_SHOT_COST);
      this.logger.warn(`Portrait failed for brand ${brandId}: ${err}`);
      throw new ServiceUnavailableException(`The portrait could not be rendered: ${this.reason(err)} No credits were charged.`);
    }
    const saved = await this.prisma.brandAvatar.update({ where: { id: avatar.id }, data: { portraitUrl } });
    return { avatar: this.avatarView(saved), remainingCredits: remaining };
  }

  /** Shoots already taken on the model stay in the gallery, labelled by the model's old name. */
  async removeAvatar(brandId: string, id: string) {
    const { count } = await this.prisma.brandAvatar.deleteMany({ where: { id, brandId } });
    if (count === 0) throw new NotFoundException('Model not found.');
    return { success: true, id };
  }

  private avatarView(a: AvatarRow) {
    return {
      id: a.id,
      name: a.name,
      gender: a.gender,
      bodyId: a.bodyId,
      bodyLabel: findModel(a.bodyId)?.label ?? a.bodyId,
      skinTone: a.skinTone,
      ageRange: a.ageRange,
      hair: a.hair,
      notes: a.notes,
      portraitUrl: a.portraitUrl,
      createdAt: a.createdAt.toISOString(),
    };
  }

  /**
   * A photo tool (background swap, ghost mannequin, ad creative) on one of the brand's garment
   * photos or an upload. Charged like a shoot: taken up front, given back if the render fails.
   */
  async edit(brandId: string, dto: PhotoToolDto) {
    let plan: ReturnType<typeof photoToolPrompt>;
    try {
      plan = photoToolPrompt({ tool: dto.tool, backdropId: dto.backdropId, format: dto.format, headline: dto.headline });
    } catch (e) {
      throw new BadRequestException(e instanceof Error ? e.message : 'Choose the tool options.');
    }
    const garment = dto.garmentId ? await this.catalog.findOne(brandId, dto.garmentId) : undefined;
    const sourceImageUrl = dto.customImageUrl?.trim() || garment?.images?.[0];
    if (!sourceImageUrl) throw new BadRequestException('Choose a garment that has a photo, or upload one.');
    if (!this.images.hasEngine(['gemini'])) throw new ServiceUnavailableException('Photo tools are not connected yet. No credits were charged.');

    const source = await loadSourceImage(sourceImageUrl);
    const remaining = await spendBrandCredits(this.prisma, brandId, PHOTO_TOOL_COST);
    if (remaining === null) throw new BadRequestException(`This costs ${PHOTO_TOOL_COST} AI credits. Buy a credit pack to keep going.`);

    let imageUrl: string;
    let provider = 'unknown';
    let engineModel = 'unknown';
    try {
      const result = await this.withTimeout(this.images.generate({ prompt: plan.prompt, images: [asDataUri(source)], engines: ['gemini'], aspectRatio: plan.aspectRatio }));
      provider = result.provider;
      engineModel = result.model;
      imageUrl = await this.store(result.url, brandId);
    } catch (err) {
      await grantBrandCredits(this.prisma, brandId, PHOTO_TOOL_COST);
      this.logger.warn(`Photo tool ${dto.tool} failed for brand ${brandId}: ${err}`);
      throw new ServiceUnavailableException(`It could not be rendered: ${this.reason(err)} No credits were charged.`);
    }

    const shot = await this.prisma.brandModelShot.create({
      data: {
        brandId,
        garmentId: garment?.id ?? null,
        modelId: `${TOOL_PREFIX}${dto.tool}`,
        poseId: '-',
        backdropId: plan.backdropId,
        framingId: plan.aspectRatio === '3:4' ? 'full' : plan.aspectRatio === '1:1' ? 'square' : 'story',
        direction: dto.headline?.trim() || null,
        prompt: plan.prompt,
        sourceImageUrl,
        imageUrl,
        provider,
        model: engineModel,
        credits: PHOTO_TOOL_COST,
      },
    });
    await this.trim(brandId);
    return { shot: this.toView(shot), remainingCredits: remaining };
  }

  async list(brandId: string) {
    const names = await this.avatarNames(brandId);
    const rows = await this.prisma.brandModelShot.findMany({
      where: { brandId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: GALLERY_MAX,
    });
    return rows.map((r) => this.toView(r, names));
  }

  async get(brandId: string, id: string) {
    const row = await this.prisma.brandModelShot.findFirst({ where: { id, brandId } });
    if (!row) throw new NotFoundException('Model shot not found.');
    return this.toView(row, await this.avatarNames(brandId));
  }

  /** The brand's model names by id, so a shot taken on one can say whose it is. */
  private async avatarNames(brandId: string) {
    const rows = await this.prisma.brandAvatar.findMany({ where: { brandId }, select: { id: true, name: true } });
    return new Map(rows.map((r) => [r.id, r.name]));
  }

  async remove(brandId: string, id: string) {
    const { count } = await this.prisma.brandModelShot.deleteMany({ where: { id, brandId } });
    if (count === 0) throw new NotFoundException('Model shot not found.');
    return { success: true, id };
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Puts the finished frame in our own storage, so it survives the engine's temporary URL. */
  private async store(urlOrData: string, brandId: string): Promise<string> {
    const image = await loadSourceImage(urlOrData);
    const saved = await this.storage.save({
      buffer: image.bytes,
      filename: `brand-model-${brandId}-${Date.now()}.png`,
      folder: 'brand-model-shots',
      mimetype: image.mimeType || 'image/png',
    });
    return saved.url;
  }

  /** The oldest shots fall off the end rather than the gallery growing without limit. */
  private async trim(brandId: string) {
    const count = await this.prisma.brandModelShot.count({ where: { brandId } });
    if (count <= GALLERY_MAX) return;
    const stale = await this.prisma.brandModelShot.findMany({
      where: { brandId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: GALLERY_MAX,
      select: { id: true },
    });
    if (stale.length) await this.prisma.brandModelShot.deleteMany({ where: { id: { in: stale.map((s) => s.id) } } });
  }

  /** Races the render against the clock, and always clears the timer so nothing is left ticking. */
  private async withTimeout<T>(work: Promise<T>): Promise<T> {
    let timer: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        work,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error('the engine took too long to answer')), RENDER_TIMEOUT_MS);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  /** Engine errors are long and internal; a brand gets the one sentence that helps. */
  private reason(err: unknown): string {
    const raw = err instanceof Error ? err.message : String(err);
    if (/quota|RESOURCE_EXHAUSTED|rate limit|429/i.test(raw)) return 'the image engine is out of quota right now.';
    if (/safety|blocked|SAFETY/i.test(raw)) return 'the engine would not render this photo. Try another garment photo.';
    if (/too long|timeout/i.test(raw)) return 'the engine took too long to answer.';
    return 'the image engine could not complete it.';
  }

  private toView(s: ShotRow, avatars?: Map<string, string>) {
    const avatarId = s.modelId.startsWith(AVATAR_PREFIX) ? s.modelId.slice(AVATAR_PREFIX.length) : null;
    return {
      id: s.id,
      garmentId: s.garmentId,
      modelId: s.modelId,
      /** Set when the shot was taken on one of the brand's own models. */
      avatarId,
      modelLabel: avatarId ? (avatars?.get(avatarId) ?? 'Deleted model') : (toolLabel(s.modelId) ?? findModel(s.modelId)?.label ?? s.modelId),
      poseId: s.poseId,
      poseLabel: findPose(s.poseId)?.label ?? s.poseId,
      backdropId: s.backdropId,
      backdropLabel: findBackdrop(s.backdropId)?.label ?? s.backdropId,
      framingId: s.framingId,
      framingLabel: findFraming(s.framingId)?.label ?? s.framingId,
      direction: s.direction,
      sourceImageUrl: s.sourceImageUrl,
      imageUrl: s.imageUrl,
      credits: s.credits,
      createdAt: s.createdAt.toISOString(),
    };
  }
}
