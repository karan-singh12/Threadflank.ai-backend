-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "GroupRole" AS ENUM ('ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('NORMAL', 'PURCHASED');

-- CreateEnum
CREATE TYPE "FriendshipStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'BRAND_MANAGER');

-- CreateEnum
CREATE TYPE "BrandStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'PENDING');

-- CreateEnum
CREATE TYPE "BrandAccountRole" AS ENUM ('OWNER', 'MANAGER', 'VIEWER', 'CONTENT', 'ANALYST');

-- CreateEnum
CREATE TYPE "BrandAuthTokenPurpose" AS ENUM ('EMAIL_VERIFY', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'FAILED');

-- CreateEnum
CREATE TYPE "ContentBlockType" AS ENUM ('PAGE', 'BANNER', 'FAQ', 'LEGAL', 'BLOCK');

-- CreateEnum
CREATE TYPE "ContentBlockStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "ContactStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CircleMemberKind" AS ENUM ('PROFILE', 'USER');

-- CreateEnum
CREATE TYPE "CircleMemberStatus" AS ENUM ('INVITED', 'ACTIVE', 'DECLINED');

-- CreateEnum
CREATE TYPE "BorrowStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'RETURNED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('PLANNING', 'LOCKED');

-- CreateEnum
CREATE TYPE "StylistVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "BrandEventType" AS ENUM ('STORE_VIEW', 'PRODUCT_VIEW', 'DRAPE', 'SAVE', 'SHARE', 'CLICK');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('CREATED', 'PAID', 'FAILED');

-- CreateEnum
CREATE TYPE "BidCycleStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "TaxonomyKind" AS ENUM ('CATEGORY', 'OCCASION');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'USER',
    "accountType" "AccountType" NOT NULL DEFAULT 'NORMAL',
    "bio" TEXT,
    "phone" TEXT,
    "location" TEXT,
    "avatar" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "lastSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "socketId" TEXT,
    "emailVerified" BOOLEAN NOT NULL DEFAULT true,
    "creditBalance" INTEGER NOT NULL DEFAULT 0,
    "freeCreditsGrantedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "userAId" TEXT NOT NULL,
    "userBId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastMessageAt" TIMESTAMP(3),
    "lastMessageId" TEXT,
    "isArchivedA" BOOLEAN NOT NULL DEFAULT false,
    "isArchivedB" BOOLEAN NOT NULL DEFAULT false,
    "isMutedA" BOOLEAN NOT NULL DEFAULT false,
    "isMutedB" BOOLEAN NOT NULL DEFAULT false,
    "isPinnedA" BOOLEAN NOT NULL DEFAULT false,
    "isPinnedB" BOOLEAN NOT NULL DEFAULT false,
    "isDeletedA" BOOLEAN NOT NULL DEFAULT false,
    "isDeletedB" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupConversation" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "avatar" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastMessageAt" TIMESTAMP(3),
    "description" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "GroupConversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GroupMember" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "role" "GroupRole" NOT NULL DEFAULT 'MEMBER',
    "mutedUntil" TIMESTAMP(3),

    CONSTRAINT "GroupMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "conversationId" TEXT,
    "groupId" TEXT,
    "edited" BOOLEAN NOT NULL DEFAULT false,
    "editedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "replyToMessageId" TEXT,
    "attachmentUrl" TEXT,
    "attachmentType" TEXT,
    "metadata" JSONB,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageReaction" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "emoji" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageReaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageRead" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageRead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageDelivery" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "traffic_logs" (
    "id" SERIAL NOT NULL,
    "ip" VARCHAR(45) NOT NULL,
    "method" VARCHAR(10) NOT NULL,
    "url" TEXT NOT NULL,
    "status_code" INTEGER NOT NULL,
    "response_time" INTEGER NOT NULL,
    "user_agent" TEXT,
    "user_id" VARCHAR(255),
    "user_type" VARCHAR(20),
    "timestamp" TIMESTAMP(3) NOT NULL,
    "request_body" JSONB,
    "error_message" TEXT,
    "suspicious" BOOLEAN NOT NULL DEFAULT false,
    "suspicion_reasons" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "traffic_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blocked_ips" (
    "id" SERIAL NOT NULL,
    "ip" VARCHAR(45) NOT NULL,
    "reason" TEXT NOT NULL,
    "category" VARCHAR(40) NOT NULL,
    "offenses" INTEGER NOT NULL DEFAULT 1,
    "blocked_requests" INTEGER NOT NULL DEFAULT 0,
    "banned_at" TIMESTAMP(3) NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blocked_ips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "security_daily_stats" (
    "date" DATE NOT NULL,
    "threats" INTEGER NOT NULL DEFAULT 0,
    "blocked_requests" INTEGER NOT NULL DEFAULT 0,
    "bans_issued" INTEGER NOT NULL DEFAULT 0,
    "categories" JSONB,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "security_daily_stats_pkey" PRIMARY KEY ("date")
);

-- CreateTable
CREATE TABLE "Friendship" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "status" "FriendshipStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Post" (
    "id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostLike" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "PostLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PostComment" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PostComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CallLog" (
    "id" TEXT NOT NULL,
    "callerId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "video" BOOLEAN NOT NULL DEFAULT false,
    "duration" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CallLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WardrobeItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brand" TEXT,
    "category" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "color" TEXT,
    "tags" JSONB,
    "wornCount" INTEGER NOT NULL DEFAULT 0,
    "lastWornAt" TIMESTAMP(3),
    "costPaid" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WardrobeItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WardrobeItemWearLog" (
    "id" TEXT NOT NULL,
    "wardrobeItemId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "wornAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lookId" TEXT,
    "eventId" TEXT,

    CONSTRAINT "WardrobeItemWearLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Look" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "occasion" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "gradient" TEXT,
    "pieces" JSONB NOT NULL,
    "liked" BOOLEAN NOT NULL DEFAULT false,
    "poseVariants" JSONB,
    "videoUrl" TEXT,
    "stylistReviewRequested" BOOLEAN NOT NULL DEFAULT false,
    "reviewRequestedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Look_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminRefreshToken" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ip" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminRefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminPasswordReset" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminPasswordReset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAuditLog" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "logoUrl" TEXT,
    "description" TEXT,
    "websiteUrl" TEXT,
    "category" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "status" "BrandStatus" NOT NULL DEFAULT 'ACTIVE',
    "socialLinks" JSONB,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "widgetKey" TEXT,
    "widgetEnabled" BOOLEAN NOT NULL DEFAULT false,
    "widgetDomains" JSONB,
    "gstin" TEXT,
    "gstVerifiedAt" TIMESTAMP(3),
    "gstVerifiedBy" TEXT,
    "notifyPrefs" JSONB,
    "plan" TEXT NOT NULL DEFAULT 'FREE',
    "planUntil" TIMESTAMP(3),
    "storeDraft" JSONB,
    "storeLayout" JSONB,
    "storePublishedAt" TIMESTAMP(3),
    "previousSlugs" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandManagerAssignment" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandManagerAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandAccount" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "BrandAccountRole" NOT NULL DEFAULT 'OWNER',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandRefreshToken" (
    "id" TEXT NOT NULL,
    "brandAccountId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userAgent" TEXT,
    "ip" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandRefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandAuthToken" (
    "id" TEXT NOT NULL,
    "brandAccountId" TEXT NOT NULL,
    "purpose" "BrandAuthTokenPurpose" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandAuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandPost" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "title" TEXT,
    "caption" TEXT NOT NULL,
    "images" JSONB NOT NULL,
    "category" TEXT,
    "taggedProducts" JSONB,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "scheduledAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "sharesCount" INTEGER NOT NULL DEFAULT 0,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandPostLike" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandPostLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandPostComment" (
    "id" TEXT NOT NULL,
    "postId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandPostComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandStory" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "mediaUrl" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL,
    "caption" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "viewsCount" INTEGER NOT NULL DEFAULT 0,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandStory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandStoryView" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandStoryView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailTemplate" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "htmlBody" TEXT NOT NULL,
    "variables" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmailTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentBlock" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "type" "ContentBlockType" NOT NULL,
    "title" TEXT,
    "body" JSONB NOT NULL,
    "status" "ContentBlockStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPasswordReset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserPasswordReset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSuspension" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT,
    "suspendedByAdminId" TEXT,
    "suspendedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "liftedAt" TIMESTAMP(3),

    CONSTRAINT "UserSuspension_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TwinProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gender" TEXT,
    "age" INTEGER,
    "heightCm" INTEGER,
    "weightKg" INTEGER,
    "skinTone" TEXT,
    "hairColor" TEXT,
    "selfieUrl" TEXT,
    "avatarUrl" TEXT,
    "baseAvatarUrl" TEXT,
    "backgroundId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TwinProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiRequestLog" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "taskType" TEXT,
    "promptTokens" INTEGER,
    "completionTokens" INTEGER,
    "totalTokens" INTEGER,
    "latencyMs" INTEGER,
    "success" BOOLEAN NOT NULL,
    "errorMessage" TEXT,
    "requestedBy" TEXT,
    "costUsd" DOUBLE PRECISION,
    "outputUrl" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiRequestLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TryOnEval" (
    "id" TEXT NOT NULL,
    "aiRequestLogId" TEXT,
    "imageUrl" TEXT NOT NULL,
    "engine" TEXT NOT NULL,
    "garmentKind" TEXT NOT NULL,
    "drapeScore" INTEGER NOT NULL,
    "fidelityScore" INTEGER NOT NULL,
    "identityScore" INTEGER NOT NULL,
    "overallScore" INTEGER NOT NULL,
    "notes" TEXT,
    "reviewerAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TryOnEval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContactInquiry" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ContactStatus" NOT NULL DEFAULT 'PENDING',
    "notes" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContactInquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudioBackground" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Studio',
    "imageUrl" TEXT,
    "cssGradient" TEXT,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudioBackground_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT,
    "link" TEXT,
    "data" JSONB,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TwinCircle" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TwinCircle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TwinCircleMember" (
    "id" TEXT NOT NULL,
    "circleId" TEXT NOT NULL,
    "kind" "CircleMemberKind" NOT NULL DEFAULT 'PROFILE',
    "status" "CircleMemberStatus" NOT NULL DEFAULT 'ACTIVE',
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "relation" TEXT,
    "gender" TEXT,
    "age" INTEGER,
    "heightCm" INTEGER,
    "weightKg" INTEGER,
    "skinTone" TEXT,
    "photo" TEXT,
    "twin" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TwinCircleMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BorrowRequest" (
    "id" TEXT NOT NULL,
    "circleId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "wardrobeItemId" TEXT NOT NULL,
    "eventId" TEXT,
    "kind" TEXT NOT NULL DEFAULT 'BORROW',
    "swapItemId" TEXT,
    "status" "BorrowStatus" NOT NULL DEFAULT 'PENDING',
    "message" TEXT,
    "neededBy" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),
    "returnedAt" TIMESTAMP(3),

    CONSTRAINT "BorrowRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL,
    "circleId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "eventType" TEXT,
    "dressCode" TEXT,
    "location" TEXT,
    "eventDate" TIMESTAMP(3),
    "budget" INTEGER,
    "notes" TEXT,
    "groupId" TEXT,
    "grwmLiveAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventOutfitPlan" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT,
    "memberId" TEXT,
    "lookId" TEXT,
    "color" TEXT,
    "note" TEXT,
    "status" "PlanStatus" NOT NULL DEFAULT 'PLANNING',
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventOutfitPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StylistProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "bio" TEXT,
    "city" TEXT,
    "specialties" JSONB,
    "portfolioUrl" TEXT,
    "status" "StylistVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verifiedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StylistProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LookStylistComment" (
    "id" TEXT NOT NULL,
    "lookId" TEXT NOT NULL,
    "stylistId" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LookStylistComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandProductVariant" (
    "id" TEXT NOT NULL,
    "brandPostId" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "colorHex" TEXT,
    "price" INTEGER,
    "inStock" BOOLEAN NOT NULL DEFAULT true,
    "stockCount" INTEGER,
    "productUrl" TEXT,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandProductVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandWidgetSession" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "origin" TEXT,
    "productUrl" TEXT,
    "success" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandWidgetSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandEvent" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "productId" TEXT,
    "type" "BrandEventType" NOT NULL,
    "userId" TEXT,
    "query" TEXT,
    "ref" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShareEvent" (
    "id" TEXT NOT NULL,
    "lookId" TEXT NOT NULL,
    "sharedBy" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "openCount" INTEGER NOT NULL DEFAULT 0,
    "lastOpenedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShareEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DrapedResult" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "slots" JSONB NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "noBackground" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DrapedResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "freeCredits" INTEGER NOT NULL DEFAULT 3,
    "videoCost" INTEGER NOT NULL DEFAULT 5,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillingSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditPack" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "pricePaise" INTEGER NOT NULL,
    "credits" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreditPack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "packId" TEXT,
    "credits" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "provider" TEXT NOT NULL DEFAULT 'razorpay',
    "providerOrderId" TEXT NOT NULL,
    "providerPaymentId" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "failureReason" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "refId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreditTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserEmailVerification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserEmailVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandProduct" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "originalPrice" DOUBLE PRECISION,
    "images" TEXT[],
    "category" TEXT NOT NULL,
    "occasions" TEXT[],
    "colors" TEXT[],
    "sizes" TEXT[],
    "stock" INTEGER NOT NULL DEFAULT 0,
    "isDrapeReady" BOOLEAN NOT NULL DEFAULT false,
    "drapeScore" INTEGER NOT NULL DEFAULT 0,
    "fitScore" INTEGER,
    "drapesCount" INTEGER NOT NULL DEFAULT 0,
    "clicksCount" INTEGER NOT NULL DEFAULT 0,
    "sharesCount" INTEGER NOT NULL DEFAULT 0,
    "buyUrl" TEXT NOT NULL,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "newDrop" BOOLEAN NOT NULL DEFAULT false,
    "collection" TEXT,
    "description" TEXT,
    "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
    "scheduledAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "sourcePostId" TEXT,
    "fitNotes" TEXT,
    "sizeChart" JSONB,
    "fabric" TEXT,
    "pattern" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "seoKeywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "drapeIssues" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "drapeCheckedAt" TIMESTAMP(3),
    "externalSource" TEXT,
    "externalId" TEXT,
    "syncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandVariant" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "size" TEXT NOT NULL DEFAULT '',
    "color" TEXT NOT NULL DEFAULT '',
    "colorHex" TEXT,
    "sku" TEXT,
    "price" DOUBLE PRECISION,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "externalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandVariant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandDrop" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "collectionName" TEXT NOT NULL,
    "description" TEXT,
    "launchDate" TIMESTAMP(3) NOT NULL,
    "bannerUrl" TEXT NOT NULL DEFAULT '',
    "productsCount" INTEGER NOT NULL DEFAULT 1,
    "teaserUrl" TEXT,
    "notifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandDrop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandPayment" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "couponCode" TEXT,
    "providerOrderId" TEXT NOT NULL,
    "providerPaymentId" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'CREATED',
    "failureReason" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandCoupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "percentOff" INTEGER NOT NULL DEFAULT 0,
    "bonusCredits" INTEGER NOT NULL DEFAULT 0,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandCoupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandContentItem" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "garmentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandContentItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandVideo" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "garmentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'RENDERING',
    "engine" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "operation" TEXT,
    "presetId" TEXT NOT NULL,
    "aspectRatio" TEXT NOT NULL,
    "durationSec" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "sourceImageUrl" TEXT NOT NULL,
    "videoUrl" TEXT,
    "error" TEXT,
    "credits" INTEGER NOT NULL,
    "refunded" BOOLEAN NOT NULL DEFAULT false,
    "showInFeed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "BrandVideo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandAvatar" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gender" TEXT NOT NULL,
    "bodyId" TEXT NOT NULL,
    "skinTone" TEXT NOT NULL,
    "ageRange" TEXT NOT NULL,
    "hair" TEXT NOT NULL,
    "notes" TEXT,
    "portraitUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandAvatar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandModelShot" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "garmentId" TEXT,
    "modelId" TEXT NOT NULL,
    "poseId" TEXT NOT NULL,
    "backdropId" TEXT NOT NULL,
    "framingId" TEXT NOT NULL,
    "direction" TEXT,
    "prompt" TEXT NOT NULL,
    "sourceImageUrl" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "showInFeed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandModelShot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandReel" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RENDERING',
    "title" TEXT NOT NULL,
    "styleId" TEXT NOT NULL,
    "aspectRatio" TEXT NOT NULL DEFAULT '9:16',
    "engine" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "videoUrl" TEXT,
    "durationSec" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "credits" INTEGER NOT NULL,
    "refunded" BOOLEAN NOT NULL DEFAULT false,
    "showInFeed" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "BrandReel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandReelShot" (
    "id" TEXT NOT NULL,
    "reelId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "garmentId" TEXT,
    "label" TEXT NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "presetId" TEXT NOT NULL,
    "operation" TEXT,
    "status" TEXT NOT NULL DEFAULT 'RENDERING',
    "sourceImageUrl" TEXT NOT NULL,
    "clipUrl" TEXT,
    "error" TEXT,
    "prompt" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandReelShot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandFollow" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandFollow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DropWaitlistEntry" (
    "id" TEXT NOT NULL,
    "dropId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DropWaitlistEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BidCycle" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "status" "BidCycleStatus" NOT NULL DEFAULT 'OPEN',
    "closedAt" TIMESTAMP(3),
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BidCycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BidSlot" (
    "id" TEXT NOT NULL,
    "cycleId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "impressionsEstimate" TEXT NOT NULL DEFAULT '',
    "projectedViews" INTEGER NOT NULL DEFAULT 0,
    "projectedDrapes" INTEGER NOT NULL DEFAULT 0,
    "minBid" INTEGER NOT NULL DEFAULT 1000,
    "winnerBrandId" TEXT,
    "winningAmount" INTEGER,
    "paid" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "BidSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bid" (
    "id" TEXT NOT NULL,
    "slotId" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bid_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandProductLike" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandProductLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandProductComment" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "brandReply" TEXT,
    "brandRepliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandProductComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscoverCategory" (
    "id" TEXT NOT NULL,
    "kind" "TaxonomyKind" NOT NULL DEFAULT 'CATEGORY',
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscoverCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandRanking" (
    "id" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "rank" INTEGER NOT NULL,
    "breakdown" JSONB NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandRanking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "occasion" TEXT,
    "bannerUrl" TEXT NOT NULL DEFAULT '',
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "joinBy" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdByAdminId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignEntry" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "productIds" TEXT[],
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlannerGap" (
    "id" TEXT NOT NULL,
    "occasion" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlannerGap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandUpdate" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'UPDATE',
    "body" TEXT NOT NULL,
    "media" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "productIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pollOptions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pollEndsAt" TIMESTAMP(3),
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandPollVote" (
    "id" TEXT NOT NULL,
    "updateId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "option" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandPollVote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandThread" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "brandUnread" INTEGER NOT NULL DEFAULT 0,
    "userUnread" INTEGER NOT NULL DEFAULT 0,
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandThread_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandThreadMessage" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "fromBrand" BOOLEAN NOT NULL,
    "body" TEXT NOT NULL,
    "brandAccountId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandThreadMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandSavedReply" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandSavedReply_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandProductReview" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "body" TEXT,
    "brandReply" TEXT,
    "brandRepliedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandProductReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandUgc" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lookId" TEXT,
    "imageUrl" TEXT NOT NULL,
    "caption" TEXT,
    "showName" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),

    CONSTRAINT "BrandUgc_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandOffer" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "code" TEXT,
    "percentOff" INTEGER,
    "amountOff" INTEGER,
    "productIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "copies" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BrandOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreatorCollab" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "brief" TEXT NOT NULL,
    "productIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "dropId" TEXT,
    "fee" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "code" TEXT NOT NULL,
    "deliverableUrl" TEXT,
    "lookIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "creatorNote" TEXT,
    "respondedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CreatorCollab_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreatorVisit" (
    "id" TEXT NOT NULL,
    "collabId" TEXT NOT NULL,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CreatorVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BrandLibraryMeta" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "folder" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BrandLibraryMeta_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "Conversation_lastMessageAt_idx" ON "Conversation"("lastMessageAt");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_userAId_userBId_key" ON "Conversation"("userAId", "userBId");

-- CreateIndex
CREATE INDEX "GroupConversation_lastMessageAt_idx" ON "GroupConversation"("lastMessageAt");

-- CreateIndex
CREATE UNIQUE INDEX "GroupMember_groupId_userId_key" ON "GroupMember"("groupId", "userId");

-- CreateIndex
CREATE INDEX "Message_conversationId_sentAt_idx" ON "Message"("conversationId", "sentAt");

-- CreateIndex
CREATE INDEX "Message_groupId_sentAt_idx" ON "Message"("groupId", "sentAt");

-- CreateIndex
CREATE INDEX "Message_senderId_idx" ON "Message"("senderId");

-- CreateIndex
CREATE UNIQUE INDEX "MessageReaction_messageId_userId_emoji_key" ON "MessageReaction"("messageId", "userId", "emoji");

-- CreateIndex
CREATE INDEX "MessageRead_readAt_idx" ON "MessageRead"("readAt");

-- CreateIndex
CREATE UNIQUE INDEX "MessageRead_messageId_userId_key" ON "MessageRead"("messageId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "MessageDelivery_messageId_userId_key" ON "MessageDelivery"("messageId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "blocked_ips_ip_key" ON "blocked_ips"("ip");

-- CreateIndex
CREATE INDEX "blocked_ips_active_expires_at_idx" ON "blocked_ips"("active", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "Friendship_senderId_receiverId_key" ON "Friendship"("senderId", "receiverId");

-- CreateIndex
CREATE UNIQUE INDEX "PostLike_postId_userId_key" ON "PostLike"("postId", "userId");

-- CreateIndex
CREATE INDEX "CallLog_callerId_idx" ON "CallLog"("callerId");

-- CreateIndex
CREATE INDEX "CallLog_receiverId_idx" ON "CallLog"("receiverId");

-- CreateIndex
CREATE INDEX "CallLog_createdAt_idx" ON "CallLog"("createdAt");

-- CreateIndex
CREATE INDEX "WardrobeItem_userId_idx" ON "WardrobeItem"("userId");

-- CreateIndex
CREATE INDEX "WardrobeItem_category_idx" ON "WardrobeItem"("category");

-- CreateIndex
CREATE INDEX "WardrobeItemWearLog_wardrobeItemId_wornAt_idx" ON "WardrobeItemWearLog"("wardrobeItemId", "wornAt");

-- CreateIndex
CREATE INDEX "WardrobeItemWearLog_userId_wornAt_idx" ON "WardrobeItemWearLog"("userId", "wornAt");

-- CreateIndex
CREATE INDEX "Look_userId_idx" ON "Look"("userId");

-- CreateIndex
CREATE INDEX "Look_stylistReviewRequested_reviewRequestedAt_idx" ON "Look"("stylistReviewRequested", "reviewRequestedAt");

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE INDEX "AdminUser_role_idx" ON "AdminUser"("role");

-- CreateIndex
CREATE INDEX "AdminRefreshToken_adminUserId_idx" ON "AdminRefreshToken"("adminUserId");

-- CreateIndex
CREATE INDEX "AdminPasswordReset_adminUserId_idx" ON "AdminPasswordReset"("adminUserId");

-- CreateIndex
CREATE INDEX "AdminAuditLog_adminUserId_idx" ON "AdminAuditLog"("adminUserId");

-- CreateIndex
CREATE INDEX "AdminAuditLog_entityType_entityId_idx" ON "AdminAuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Brand_widgetKey_key" ON "Brand"("widgetKey");

-- CreateIndex
CREATE INDEX "Brand_status_idx" ON "Brand"("status");

-- CreateIndex
CREATE INDEX "Brand_isDeleted_idx" ON "Brand"("isDeleted");

-- CreateIndex
CREATE INDEX "Brand_status_isDeleted_name_idx" ON "Brand"("status", "isDeleted", "name");

-- CreateIndex
CREATE INDEX "Brand_previousSlugs_idx" ON "Brand" USING GIN ("previousSlugs");

-- CreateIndex
CREATE UNIQUE INDEX "BrandManagerAssignment_adminUserId_brandId_key" ON "BrandManagerAssignment"("adminUserId", "brandId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandAccount_email_key" ON "BrandAccount"("email");

-- CreateIndex
CREATE INDEX "BrandAccount_brandId_idx" ON "BrandAccount"("brandId");

-- CreateIndex
CREATE INDEX "BrandRefreshToken_brandAccountId_idx" ON "BrandRefreshToken"("brandAccountId");

-- CreateIndex
CREATE INDEX "BrandRefreshToken_tokenHash_idx" ON "BrandRefreshToken"("tokenHash");

-- CreateIndex
CREATE INDEX "BrandAuthToken_brandAccountId_purpose_idx" ON "BrandAuthToken"("brandAccountId", "purpose");

-- CreateIndex
CREATE INDEX "BrandAuthToken_tokenHash_idx" ON "BrandAuthToken"("tokenHash");

-- CreateIndex
CREATE INDEX "BrandPost_brandId_status_idx" ON "BrandPost"("brandId", "status");

-- CreateIndex
CREATE INDEX "BrandPost_status_scheduledAt_idx" ON "BrandPost"("status", "scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "BrandPostLike_postId_userId_key" ON "BrandPostLike"("postId", "userId");

-- CreateIndex
CREATE INDEX "BrandPostComment_postId_idx" ON "BrandPostComment"("postId");

-- CreateIndex
CREATE INDEX "BrandStory_brandId_expiresAt_idx" ON "BrandStory"("brandId", "expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "BrandStoryView_storyId_userId_key" ON "BrandStoryView"("storyId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "EmailTemplate_key_key" ON "EmailTemplate"("key");

-- CreateIndex
CREATE UNIQUE INDEX "ContentBlock_key_key" ON "ContentBlock"("key");

-- CreateIndex
CREATE INDEX "ContentBlock_type_status_idx" ON "ContentBlock"("type", "status");

-- CreateIndex
CREATE INDEX "UserPasswordReset_userId_idx" ON "UserPasswordReset"("userId");

-- CreateIndex
CREATE INDEX "UserSuspension_userId_liftedAt_idx" ON "UserSuspension"("userId", "liftedAt");

-- CreateIndex
CREATE UNIQUE INDEX "TwinProfile_userId_key" ON "TwinProfile"("userId");

-- CreateIndex
CREATE INDEX "AiRequestLog_provider_model_idx" ON "AiRequestLog"("provider", "model");

-- CreateIndex
CREATE INDEX "AiRequestLog_createdAt_idx" ON "AiRequestLog"("createdAt");

-- CreateIndex
CREATE INDEX "AiRequestLog_requestedBy_createdAt_idx" ON "AiRequestLog"("requestedBy", "createdAt");

-- CreateIndex
CREATE INDEX "AiRequestLog_taskType_createdAt_idx" ON "AiRequestLog"("taskType", "createdAt");

-- CreateIndex
CREATE INDEX "TryOnEval_engine_garmentKind_idx" ON "TryOnEval"("engine", "garmentKind");

-- CreateIndex
CREATE INDEX "TryOnEval_createdAt_idx" ON "TryOnEval"("createdAt");

-- CreateIndex
CREATE INDEX "ContactInquiry_status_createdAt_idx" ON "ContactInquiry"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ContactInquiry_email_idx" ON "ContactInquiry"("email");

-- CreateIndex
CREATE INDEX "StudioBackground_isActive_order_idx" ON "StudioBackground"("isActive", "order");

-- CreateIndex
CREATE INDEX "Notification_userId_readAt_idx" ON "Notification"("userId", "readAt");

-- CreateIndex
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "TwinCircle_ownerId_key" ON "TwinCircle"("ownerId");

-- CreateIndex
CREATE INDEX "TwinCircleMember_userId_status_idx" ON "TwinCircleMember"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "TwinCircleMember_circleId_userId_key" ON "TwinCircleMember"("circleId", "userId");

-- CreateIndex
CREATE INDEX "BorrowRequest_ownerId_status_idx" ON "BorrowRequest"("ownerId", "status");

-- CreateIndex
CREATE INDEX "BorrowRequest_requesterId_status_idx" ON "BorrowRequest"("requesterId", "status");

-- CreateIndex
CREATE INDEX "Event_circleId_eventDate_idx" ON "Event"("circleId", "eventDate");

-- CreateIndex
CREATE UNIQUE INDEX "EventOutfitPlan_eventId_userId_key" ON "EventOutfitPlan"("eventId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "EventOutfitPlan_eventId_memberId_key" ON "EventOutfitPlan"("eventId", "memberId");

-- CreateIndex
CREATE UNIQUE INDEX "StylistProfile_userId_key" ON "StylistProfile"("userId");

-- CreateIndex
CREATE INDEX "StylistProfile_status_idx" ON "StylistProfile"("status");

-- CreateIndex
CREATE INDEX "LookStylistComment_lookId_idx" ON "LookStylistComment"("lookId");

-- CreateIndex
CREATE INDEX "LookStylistComment_stylistId_idx" ON "LookStylistComment"("stylistId");

-- CreateIndex
CREATE INDEX "BrandProductVariant_brandPostId_idx" ON "BrandProductVariant"("brandPostId");

-- CreateIndex
CREATE INDEX "BrandWidgetSession_brandId_createdAt_idx" ON "BrandWidgetSession"("brandId", "createdAt");

-- CreateIndex
CREATE INDEX "BrandEvent_brandId_type_createdAt_idx" ON "BrandEvent"("brandId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "BrandEvent_productId_type_createdAt_idx" ON "BrandEvent"("productId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "BrandEvent_createdAt_idx" ON "BrandEvent"("createdAt");

-- CreateIndex
CREATE INDEX "BrandEvent_ref_idx" ON "BrandEvent"("ref");

-- CreateIndex
CREATE UNIQUE INDEX "ShareEvent_token_key" ON "ShareEvent"("token");

-- CreateIndex
CREATE INDEX "ShareEvent_sharedBy_idx" ON "ShareEvent"("sharedBy");

-- CreateIndex
CREATE INDEX "ShareEvent_createdAt_idx" ON "ShareEvent"("createdAt");

-- CreateIndex
CREATE INDEX "DrapedResult_userId_createdAt_idx" ON "DrapedResult"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_providerOrderId_key" ON "Payment"("providerOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_providerPaymentId_key" ON "Payment"("providerPaymentId");

-- CreateIndex
CREATE INDEX "Payment_userId_createdAt_idx" ON "Payment"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Payment_status_createdAt_idx" ON "Payment"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CreditTransaction_userId_createdAt_idx" ON "CreditTransaction"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "UserEmailVerification_userId_idx" ON "UserEmailVerification"("userId");

-- CreateIndex
CREATE INDEX "UserEmailVerification_tokenHash_idx" ON "UserEmailVerification"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "BrandProduct_sourcePostId_key" ON "BrandProduct"("sourcePostId");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_createdAt_idx" ON "BrandProduct"("brandId", "createdAt");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_status_idx" ON "BrandProduct"("brandId", "status");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_collection_idx" ON "BrandProduct"("brandId", "collection");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_category_idx" ON "BrandProduct"("brandId", "category");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_status_createdAt_idx" ON "BrandProduct"("brandId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_status_price_idx" ON "BrandProduct"("brandId", "status", "price");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_status_featured_idx" ON "BrandProduct"("brandId", "status", "featured");

-- CreateIndex
CREATE INDEX "BrandProduct_status_publishedAt_id_idx" ON "BrandProduct"("status", "publishedAt" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_status_publishedAt_idx" ON "BrandProduct"("brandId", "status", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "BrandProduct_category_status_publishedAt_idx" ON "BrandProduct"("category", "status", "publishedAt");

-- CreateIndex
CREATE INDEX "BrandProduct_brandId_externalSource_externalId_idx" ON "BrandProduct"("brandId", "externalSource", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandProduct_brandId_sku_key" ON "BrandProduct"("brandId", "sku");

-- CreateIndex
CREATE INDEX "BrandVariant_productId_sortOrder_idx" ON "BrandVariant"("productId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "BrandVariant_productId_size_color_key" ON "BrandVariant"("productId", "size", "color");

-- CreateIndex
CREATE INDEX "BrandDrop_brandId_launchDate_idx" ON "BrandDrop"("brandId", "launchDate");

-- CreateIndex
CREATE UNIQUE INDEX "BrandPayment_providerOrderId_key" ON "BrandPayment"("providerOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandPayment_providerPaymentId_key" ON "BrandPayment"("providerPaymentId");

-- CreateIndex
CREATE INDEX "BrandPayment_brandId_createdAt_idx" ON "BrandPayment"("brandId", "createdAt");

-- CreateIndex
CREATE INDEX "BrandPayment_status_createdAt_idx" ON "BrandPayment"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BrandCoupon_code_key" ON "BrandCoupon"("code");

-- CreateIndex
CREATE INDEX "BrandContentItem_brandId_createdAt_idx" ON "BrandContentItem"("brandId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BrandContentItem_brandId_contentType_idx" ON "BrandContentItem"("brandId", "contentType");

-- CreateIndex
CREATE INDEX "BrandVideo_brandId_createdAt_idx" ON "BrandVideo"("brandId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BrandVideo_status_idx" ON "BrandVideo"("status");

-- CreateIndex
CREATE INDEX "BrandAvatar_brandId_createdAt_idx" ON "BrandAvatar"("brandId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BrandModelShot_brandId_createdAt_idx" ON "BrandModelShot"("brandId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BrandModelShot_brandId_garmentId_idx" ON "BrandModelShot"("brandId", "garmentId");

-- CreateIndex
CREATE INDEX "BrandReel_brandId_createdAt_idx" ON "BrandReel"("brandId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BrandReel_status_idx" ON "BrandReel"("status");

-- CreateIndex
CREATE INDEX "BrandReelShot_reelId_idx" ON "BrandReelShot"("reelId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandReelShot_reelId_position_key" ON "BrandReelShot"("reelId", "position");

-- CreateIndex
CREATE INDEX "BrandFollow_userId_createdAt_idx" ON "BrandFollow"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BrandFollow_brandId_userId_key" ON "BrandFollow"("brandId", "userId");

-- CreateIndex
CREATE INDEX "DropWaitlistEntry_userId_idx" ON "DropWaitlistEntry"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "DropWaitlistEntry_dropId_userId_key" ON "DropWaitlistEntry"("dropId", "userId");

-- CreateIndex
CREATE INDEX "BidCycle_status_endsAt_idx" ON "BidCycle"("status", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "BidSlot_cycleId_rank_key" ON "BidSlot"("cycleId", "rank");

-- CreateIndex
CREATE INDEX "Bid_slotId_amount_idx" ON "Bid"("slotId", "amount");

-- CreateIndex
CREATE INDEX "Bid_brandId_idx" ON "Bid"("brandId");

-- CreateIndex
CREATE INDEX "BrandProductLike_userId_idx" ON "BrandProductLike"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "BrandProductLike_productId_userId_key" ON "BrandProductLike"("productId", "userId");

-- CreateIndex
CREATE INDEX "BrandProductComment_productId_createdAt_idx" ON "BrandProductComment"("productId", "createdAt");

-- CreateIndex
CREATE INDEX "DiscoverCategory_kind_isActive_sortOrder_idx" ON "DiscoverCategory"("kind", "isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "DiscoverCategory_kind_slug_key" ON "DiscoverCategory"("kind", "slug");

-- CreateIndex
CREATE INDEX "BrandRanking_month_rank_idx" ON "BrandRanking"("month", "rank");

-- CreateIndex
CREATE INDEX "BrandRanking_brandId_month_idx" ON "BrandRanking"("brandId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "BrandRanking_month_brandId_key" ON "BrandRanking"("month", "brandId");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_slug_key" ON "Campaign"("slug");

-- CreateIndex
CREATE INDEX "Campaign_isActive_startsAt_endsAt_idx" ON "Campaign"("isActive", "startsAt", "endsAt");

-- CreateIndex
CREATE INDEX "CampaignEntry_brandId_idx" ON "CampaignEntry"("brandId");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignEntry_campaignId_brandId_key" ON "CampaignEntry"("campaignId", "brandId");

-- CreateIndex
CREATE INDEX "PlannerGap_createdAt_idx" ON "PlannerGap"("createdAt");

-- CreateIndex
CREATE INDEX "PlannerGap_occasion_createdAt_idx" ON "PlannerGap"("occasion", "createdAt");

-- CreateIndex
CREATE INDEX "BrandUpdate_brandId_publishedAt_idx" ON "BrandUpdate"("brandId", "publishedAt" DESC);

-- CreateIndex
CREATE INDEX "BrandUpdate_publishedAt_idx" ON "BrandUpdate"("publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "BrandPollVote_updateId_userId_key" ON "BrandPollVote"("updateId", "userId");

-- CreateIndex
CREATE INDEX "BrandThread_brandId_lastMessageAt_idx" ON "BrandThread"("brandId", "lastMessageAt" DESC);

-- CreateIndex
CREATE INDEX "BrandThread_userId_lastMessageAt_idx" ON "BrandThread"("userId", "lastMessageAt" DESC);

-- CreateIndex
CREATE INDEX "BrandThreadMessage_threadId_createdAt_idx" ON "BrandThreadMessage"("threadId", "createdAt");

-- CreateIndex
CREATE INDEX "BrandSavedReply_brandId_idx" ON "BrandSavedReply"("brandId");

-- CreateIndex
CREATE INDEX "BrandProductReview_brandId_createdAt_idx" ON "BrandProductReview"("brandId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "BrandProductReview_productId_createdAt_idx" ON "BrandProductReview"("productId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "BrandProductReview_productId_userId_key" ON "BrandProductReview"("productId", "userId");

-- CreateIndex
CREATE INDEX "BrandUgc_brandId_status_createdAt_idx" ON "BrandUgc"("brandId", "status", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "BrandUgc_brandId_lookId_key" ON "BrandUgc"("brandId", "lookId");

-- CreateIndex
CREATE INDEX "BrandOffer_brandId_isActive_endsAt_idx" ON "BrandOffer"("brandId", "isActive", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "CreatorCollab_code_key" ON "CreatorCollab"("code");

-- CreateIndex
CREATE INDEX "CreatorCollab_brandId_status_idx" ON "CreatorCollab"("brandId", "status");

-- CreateIndex
CREATE INDEX "CreatorCollab_creatorId_status_idx" ON "CreatorCollab"("creatorId", "status");

-- CreateIndex
CREATE INDEX "CreatorVisit_collabId_createdAt_idx" ON "CreatorVisit"("collabId", "createdAt");

-- CreateIndex
CREATE INDEX "BrandLibraryMeta_brandId_folder_idx" ON "BrandLibraryMeta"("brandId", "folder");

-- CreateIndex
CREATE UNIQUE INDEX "BrandLibraryMeta_kind_itemId_key" ON "BrandLibraryMeta"("kind", "itemId");

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_userAId_fkey" FOREIGN KEY ("userAId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_userBId_fkey" FOREIGN KEY ("userBId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupConversation" ADD CONSTRAINT "GroupConversation_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMember" ADD CONSTRAINT "GroupMember_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "GroupConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GroupMember" ADD CONSTRAINT "GroupMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "GroupConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReaction" ADD CONSTRAINT "MessageReaction_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReaction" ADD CONSTRAINT "MessageReaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageRead" ADD CONSTRAINT "MessageRead_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageRead" ADD CONSTRAINT "MessageRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageDelivery" ADD CONSTRAINT "MessageDelivery_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageDelivery" ADD CONSTRAINT "MessageDelivery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Friendship" ADD CONSTRAINT "Friendship_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostLike" ADD CONSTRAINT "PostLike_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostLike" ADD CONSTRAINT "PostLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostComment" ADD CONSTRAINT "PostComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PostComment" ADD CONSTRAINT "PostComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CallLog" ADD CONSTRAINT "CallLog_callerId_fkey" FOREIGN KEY ("callerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CallLog" ADD CONSTRAINT "CallLog_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WardrobeItem" ADD CONSTRAINT "WardrobeItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WardrobeItemWearLog" ADD CONSTRAINT "WardrobeItemWearLog_wardrobeItemId_fkey" FOREIGN KEY ("wardrobeItemId") REFERENCES "WardrobeItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Look" ADD CONSTRAINT "Look_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminRefreshToken" ADD CONSTRAINT "AdminRefreshToken_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminPasswordReset" ADD CONSTRAINT "AdminPasswordReset_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminAuditLog" ADD CONSTRAINT "AdminAuditLog_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandManagerAssignment" ADD CONSTRAINT "BrandManagerAssignment_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandManagerAssignment" ADD CONSTRAINT "BrandManagerAssignment_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandAccount" ADD CONSTRAINT "BrandAccount_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandRefreshToken" ADD CONSTRAINT "BrandRefreshToken_brandAccountId_fkey" FOREIGN KEY ("brandAccountId") REFERENCES "BrandAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandAuthToken" ADD CONSTRAINT "BrandAuthToken_brandAccountId_fkey" FOREIGN KEY ("brandAccountId") REFERENCES "BrandAccount"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandPost" ADD CONSTRAINT "BrandPost_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandPostLike" ADD CONSTRAINT "BrandPostLike_postId_fkey" FOREIGN KEY ("postId") REFERENCES "BrandPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandPostComment" ADD CONSTRAINT "BrandPostComment_postId_fkey" FOREIGN KEY ("postId") REFERENCES "BrandPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandStory" ADD CONSTRAINT "BrandStory_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandStoryView" ADD CONSTRAINT "BrandStoryView_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "BrandStory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TwinProfile" ADD CONSTRAINT "TwinProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TryOnEval" ADD CONSTRAINT "TryOnEval_aiRequestLogId_fkey" FOREIGN KEY ("aiRequestLogId") REFERENCES "AiRequestLog"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TwinCircleMember" ADD CONSTRAINT "TwinCircleMember_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "TwinCircle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BorrowRequest" ADD CONSTRAINT "BorrowRequest_wardrobeItemId_fkey" FOREIGN KEY ("wardrobeItemId") REFERENCES "WardrobeItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "TwinCircle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventOutfitPlan" ADD CONSTRAINT "EventOutfitPlan_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventOutfitPlan" ADD CONSTRAINT "EventOutfitPlan_lookId_fkey" FOREIGN KEY ("lookId") REFERENCES "Look"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LookStylistComment" ADD CONSTRAINT "LookStylistComment_lookId_fkey" FOREIGN KEY ("lookId") REFERENCES "Look"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandProductVariant" ADD CONSTRAINT "BrandProductVariant_brandPostId_fkey" FOREIGN KEY ("brandPostId") REFERENCES "BrandPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandWidgetSession" ADD CONSTRAINT "BrandWidgetSession_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandEvent" ADD CONSTRAINT "BrandEvent_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShareEvent" ADD CONSTRAINT "ShareEvent_lookId_fkey" FOREIGN KEY ("lookId") REFERENCES "Look"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_packId_fkey" FOREIGN KEY ("packId") REFERENCES "CreditPack"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandProduct" ADD CONSTRAINT "BrandProduct_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandVariant" ADD CONSTRAINT "BrandVariant_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BrandProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandDrop" ADD CONSTRAINT "BrandDrop_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandPayment" ADD CONSTRAINT "BrandPayment_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandContentItem" ADD CONSTRAINT "BrandContentItem_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandVideo" ADD CONSTRAINT "BrandVideo_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandAvatar" ADD CONSTRAINT "BrandAvatar_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandModelShot" ADD CONSTRAINT "BrandModelShot_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandReel" ADD CONSTRAINT "BrandReel_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandReelShot" ADD CONSTRAINT "BrandReelShot_reelId_fkey" FOREIGN KEY ("reelId") REFERENCES "BrandReel"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandFollow" ADD CONSTRAINT "BrandFollow_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandFollow" ADD CONSTRAINT "BrandFollow_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropWaitlistEntry" ADD CONSTRAINT "DropWaitlistEntry_dropId_fkey" FOREIGN KEY ("dropId") REFERENCES "BrandDrop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DropWaitlistEntry" ADD CONSTRAINT "DropWaitlistEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BidSlot" ADD CONSTRAINT "BidSlot_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "BidCycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "BidSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bid" ADD CONSTRAINT "Bid_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandProductLike" ADD CONSTRAINT "BrandProductLike_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BrandProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandProductComment" ADD CONSTRAINT "BrandProductComment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BrandProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandRanking" ADD CONSTRAINT "BrandRanking_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignEntry" ADD CONSTRAINT "CampaignEntry_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignEntry" ADD CONSTRAINT "CampaignEntry_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandUpdate" ADD CONSTRAINT "BrandUpdate_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandPollVote" ADD CONSTRAINT "BrandPollVote_updateId_fkey" FOREIGN KEY ("updateId") REFERENCES "BrandUpdate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandPollVote" ADD CONSTRAINT "BrandPollVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandThread" ADD CONSTRAINT "BrandThread_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandThread" ADD CONSTRAINT "BrandThread_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandThreadMessage" ADD CONSTRAINT "BrandThreadMessage_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "BrandThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandSavedReply" ADD CONSTRAINT "BrandSavedReply_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandProductReview" ADD CONSTRAINT "BrandProductReview_productId_fkey" FOREIGN KEY ("productId") REFERENCES "BrandProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandProductReview" ADD CONSTRAINT "BrandProductReview_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandProductReview" ADD CONSTRAINT "BrandProductReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandUgc" ADD CONSTRAINT "BrandUgc_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandUgc" ADD CONSTRAINT "BrandUgc_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BrandOffer" ADD CONSTRAINT "BrandOffer_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorCollab" ADD CONSTRAINT "CreatorCollab_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorCollab" ADD CONSTRAINT "CreatorCollab_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreatorVisit" ADD CONSTRAINT "CreatorVisit_collabId_fkey" FOREIGN KEY ("collabId") REFERENCES "CreatorCollab"("id") ON DELETE CASCADE ON UPDATE CASCADE;

