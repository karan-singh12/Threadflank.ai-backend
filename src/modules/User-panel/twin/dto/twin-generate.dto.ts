import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const TWIN_PARTS = ['both', 'portrait', 'body'] as const;
export type TwinPart = (typeof TWIN_PARTS)[number];

// Builds the twin from a selfie: a portrait, a full-body photo, or both
export class TwinGenerateDto {
    // Data URI or public URL
    @IsString()
    image: string;

    // both (default) makes the portrait first, then the body from it
    @IsIn(TWIN_PARTS)
    @IsOptional()
    part?: TwinPart;

    @IsString()
    @IsOptional()
    @MaxLength(20)
    gender?: string;

    @Type(() => Number)
    @IsInt()
    @IsOptional()
    @Min(1)
    @Max(120)
    age?: number;

    @Type(() => Number)
    @IsInt()
    @IsOptional()
    @Min(50)
    @Max(250)
    heightCm?: number;

    @Type(() => Number)
    @IsInt()
    @IsOptional()
    @Min(10)
    @Max(300)
    weightKg?: number;

    @IsString()
    @IsOptional()
    @MaxLength(60)
    skinTone?: string;
}
