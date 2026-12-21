import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtStrategy } from '../../modules/User-panel/auth/strategies/jwt.strategy';
import { AuthenticatedUser } from '../interfaces/jwt-payload.interface';

// Like AuthGuard, but a missing or invalid token just means an anonymous request
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(private readonly jwtStrategy: JwtStrategy) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (token) {
      try {
        const payload = await this.jwtStrategy.verify(token);
        request['user'] = payload as AuthenticatedUser;
      } catch {
        request['user'] = undefined;
      }
    } else {
      request['user'] = undefined;
    }

    return true;
  }

  private extractTokenFromHeader(request: any): string | undefined {
    const authHeader = request.headers?.authorization;
    if (!authHeader) return undefined;
    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' ? token : undefined;
  }
}
