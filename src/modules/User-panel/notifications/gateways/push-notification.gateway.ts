import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { AppLogger } from '../../../../shared/logger/logger.service';

@WebSocketGateway({
  cors:      { origin: '*' },
  namespace: '/',
})
export class PushNotificationGateway implements OnGatewayInit {
  @WebSocketServer()
  server: Server;

  private readonly logger = new AppLogger();

  afterInit() {
    this.logger.info('PushNotificationGateway', 'Ready');
  }

  notify(userId: string, event: string, payload: Record<string, unknown>): void {
    this.server.to(`user:${userId}`).emit(event, {
      ...payload,
      timestamp: new Date().toISOString(),
    });
  }

  notifyFriendRequest(targetUserId: string, request: Record<string, unknown>): void {
    this.notify(targetUserId, 'notification:friendRequest', {
      type:    'FRIEND_REQUEST',
      message: 'You have a new friend request',
      data:    request,
    });
  }

  notifyFriendAccepted(targetUserId: string, friendship: Record<string, unknown>): void {
    this.notify(targetUserId, 'notification:friendAccepted', {
      type:    'FRIEND_ACCEPTED',
      message: 'Your friend request was accepted',
      data:    friendship,
    });
  }

  // Only for users who aren't in the conversation
  notifyNewMessage(targetUserId: string, message: Record<string, unknown>): void {
    this.notify(targetUserId, 'notification:message', {
      type:    'NEW_MESSAGE',
      message: 'You have a new message',
      data:    message,
    });
  }
}
