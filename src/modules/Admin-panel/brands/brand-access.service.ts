import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { MESSAGES } from '../../../common/constants/messages.constant';
import { AuthenticatedAdmin } from '../../../common/interfaces/admin-jwt-payload.interface';
import { AdminRole } from '@prisma/client';

// SUPER_ADMIN and ADMIN can manage any brand, a BRAND_MANAGER only the brands assigned to them
@Injectable()
export class BrandAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async assertAccess(admin: AuthenticatedAdmin, brandId: string): Promise<void> {
    if (admin.role === AdminRole.SUPER_ADMIN || admin.role === AdminRole.ADMIN) return;

    const assignment = await this.prisma.brandManagerAssignment.findUnique({
      where: { adminUserId_brandId: { adminUserId: admin.adminUserId, brandId } },
    });

    if (!assignment) {
      throw new ForbiddenException(MESSAGES.brands.notAssigned);
    }
  }

  // The brandId filter for a BRAND_MANAGER, undefined for SUPER_ADMIN and ADMIN
  async scopedBrandIds(admin: AuthenticatedAdmin): Promise<string[] | undefined> {
    if (admin.role === AdminRole.SUPER_ADMIN || admin.role === AdminRole.ADMIN) return undefined;

    const assignments = await this.prisma.brandManagerAssignment.findMany({
      where: { adminUserId: admin.adminUserId },
      select: { brandId: true },
    });
    return assignments.map((a) => a.brandId);
  }
}
