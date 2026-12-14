import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { isPreview } from './preview-admin';

export interface JwtPayload {
  sub: string;
  phone: string;
  role: UserRole;
  previewPageEditor?: boolean;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret || secret.length < 16) {
      throw new Error('JWT_SECRET must be set to a value of at least 16 characters.');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload?.sub || !payload.phone) throw new UnauthorizedException();
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, phone: true, role: true, isActive: true },
    });
    if (!user || !user.isActive || user.phone !== payload.phone) {
      throw new UnauthorizedException();
    }
    return {
      userId: user.id,
      phone: user.phone,
      role: user.role,
      previewPageEditor: isPreview() && payload.previewPageEditor === true,
    };
  }
}
