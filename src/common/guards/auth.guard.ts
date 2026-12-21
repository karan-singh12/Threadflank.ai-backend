import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtStrategy } from '../../modules/User-panel/auth/strategies/jwt.strategy';
import { MESSAGES } from '../constants/messages.constant';
import { AuthenticatedUser } from '../interfaces/jwt-payload.interface';

// Verifies the Bearer token and puts the payload on request.user
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwtStrategy: JwtStrategy) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token   = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException(MESSAGES.auth.tokenMissing);
    }

    // verify() throws UnauthorizedException for a bad token
    const payload = await this.jwtStrategy.verify(token);
    request['user'] = payload as AuthenticatedUser;
    return true;
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const authHeader = request.headers?.authorization;
    if (!authHeader) return undefined;
    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' ? token : undefined;
  }
}
