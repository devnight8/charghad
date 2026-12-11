import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRole } from '@prisma/client';
import { isPreview } from './preview-admin';

export interface JwtPayload {
  sub: string;
  phone: string;
  role: UserRole;
  previewPageEditor?: boolean;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'charghad-dev-jwt-secret',
    });
  }

  validate(payload: JwtPayload) {
    return {
      userId: payload.sub,
      phone: payload.phone,
      role: payload.role,
      previewPageEditor: isPreview() && payload.previewPageEditor === true,
    };
  }
}
