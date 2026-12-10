import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthRequest } from '../../../common/auth-request';
import { AuthService } from '../auth.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthRequest>();
    const match = /^Bearer (\S+)$/i.exec(req.headers.authorization || '');
    if (!match) {
      throw new UnauthorizedException('Debes iniciar sesión para continuar.');
    }
    req.user = await this.auth.verifyToken(match[1]);
    return true;
  }
}
