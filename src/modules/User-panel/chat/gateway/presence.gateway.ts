import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { PrismaService } from "../../../../prisma/prisma.service";
import { RedisService } from "../../../../cache/redis.service";
import { JwtStrategy } from "../../auth/strategies/jwt.strategy";
import { AppLogger } from "../../../../shared/logger/logger.service";

@WebSocketGateway({
  cors: { origin: "*" },
  namespace: "/",
})
export class PresenceGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit {
  @WebSocketServer()
  server: Server;

  private readonly logger = new AppLogger();

  constructor(
    private readonly jwtStrategy: JwtStrategy,
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
  ) { }

  afterInit() {
    this.logger.info("PresenceGateway", "PresenceGateway initialized.");
  }

  async handleConnection(client: Socket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.query?.token;

      if (!token) {
        this.logger.warn("PresenceGateway", `Connection rejected: Token missing for socket ${client.id}`);
        client.disconnect();
        return;
      }

      const payload = await this.jwtStrategy.verify(token);

      const userId = payload.userId;
      client.data.userId = userId;

      // Await the join so the room state is ready
      await client.join(`user:${userId}`);

      let onlineCount = 1;
      try {
        const clientRedis = this.redisService.getClient();
        if (clientRedis.status === "ready") {
          await clientRedis.sadd(`online_user:${userId}`, client.id);
          onlineCount = await clientRedis.scard(`online_user:${userId}`);
        } else {
          const localSockets = (this.server as any).adapter.rooms.get(`user:${userId}`);
          onlineCount = localSockets ? localSockets.size : 1;
        }
      } catch (err) {
        const localSockets = (this.server as any).adapter.rooms.get(`user:${userId}`);
        onlineCount = localSockets ? localSockets.size : 1;
      }

      await this.prisma.user.update({
        where: { id: userId },
        data: {
          isOnline: true,
          socketId: client.id,
          lastSeen: new Date(),
        },
      });

      // Tell the new client who is online
      const onlineUsers = await this.prisma.user.findMany({
        where: { isOnline: true },
        select: { id: true },
      });
      client.emit("initialOnlineUsers", onlineUsers.map((u) => u.id));

      // Only announce presence for the user's first tab
      if (onlineCount === 1) {
        this.server.emit("userOnline", { userId });
      }
      this.logger.info("PresenceGateway", `Connected: user ${userId} (${client.id}), total sessions: ${onlineCount}`);
    } catch (err) {
      this.logger.error("PresenceGateway", `Connection verification failed for socket ${client.id}:`, err);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = client.data?.userId;
    if (userId) {
      let onlineCount = 0;
      try {
        const clientRedis = this.redisService.getClient();
        if (clientRedis.status === "ready") {
          await clientRedis.srem(`online_user:${userId}`, client.id);
          onlineCount = await clientRedis.scard(`online_user:${userId}`);
        } else {
          // Socket.IO already removed this socket from the room, so this is
          // the number of other open tabs
          const localSockets = (this.server as any).adapter.rooms.get(`user:${userId}`);
          onlineCount = localSockets ? localSockets.size : 0;
        }
      } catch (err) {
        const localSockets = (this.server as any).adapter.rooms.get(`user:${userId}`);
        onlineCount = localSockets ? localSockets.size : 0;
      }

      // Last tab closed, mark offline
      if (onlineCount === 0) {
        // Nest doesn't await this hook, so a failed write would be an unhandled
        // rejection. updateMany also tolerates a user that no longer exists
        try {
          await this.prisma.user.updateMany({
            where: { id: userId },
            data: {
              isOnline: false,
              socketId: null,
              lastSeen: new Date(),
            },
          });
        } catch (err) {
          this.logger.error("PresenceGateway", `Couldn't mark user ${userId} offline:`, err);
        }

        this.server.emit("userOffline", { userId });
        this.logger.info("PresenceGateway", `Disconnected last session: user ${userId}`);
      } else {
        this.logger.info("PresenceGateway", `Disconnected session: user ${userId} (remaining tabs: ${onlineCount})`);
      }
    }
  }
}
