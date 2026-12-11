import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, createHmac, randomBytes } from 'crypto';
import { AuthService } from './auth.service';
import { isPreview } from './preview-admin';

export const PREVIEW_GITHUB_PATH = '/api/v1/auth/preview-github';
export const GITHUB_STATE_COOKIE = 'charghad_github_state';
export const GITHUB_SESSION_COOKIE = 'charghad_github_session';
export const GITHUB_STATE_TTL_SECONDS = 600;
export const GITHUB_SESSION_TTL_SECONDS = 90;

const githubAuthorizeUrl = 'https://github.com/login/oauth/authorize';
const githubTokenUrl = 'https://github.com/login/oauth/access_token';
const githubUserUrl = 'https://api.github.com/user';

@Injectable()
export class PreviewGitHubService {
  constructor(private readonly jwt: JwtService, private readonly auth: AuthService) {}

  private config() {
    const { PREVIEW_GITHUB_CLIENT_ID: clientId, PREVIEW_GITHUB_CLIENT_SECRET: clientSecret,
      PREVIEW_GITHUB_OWNER_ID: ownerId, FRONTEND_URL: siteUrl } = process.env;
    if (!isPreview() || !clientId || !clientSecret || !ownerId || !/^\d+$/.test(ownerId) || !siteUrl) {
      return null;
    }
    return { clientId, clientSecret, ownerId, callback: new URL(`${PREVIEW_GITHUB_PATH}/callback`, siteUrl).href };
  }

  get enabled() {
    return Boolean(this.config());
  }

  private signingKey(clientSecret: string, purpose: string) {
    return createHmac('sha256', clientSecret).update(purpose).digest('hex');
  }

  async start() {
    const config = this.config();
    if (!config) throw new NotFoundException();
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const cookie = await this.jwt.signAsync({ state, verifier }, {
      secret: this.signingKey(config.clientSecret, GITHUB_STATE_COOKIE),
      audience: GITHUB_STATE_COOKIE,
      expiresIn: GITHUB_STATE_TTL_SECONDS,
    });
    const destination = new URL(githubAuthorizeUrl);
    destination.search = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: config.callback,
      state,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      scope: '',
      allow_signup: 'false',
    }).toString();
    return { destination: destination.href, cookie };
  }

  async complete(code: unknown, state: unknown, cookie?: string) {
    const config = this.config();
    if (!config) throw new NotFoundException();
    if (!cookie || typeof code !== 'string' || typeof state !== 'string') throw new UnauthorizedException();

    const pending = await this.jwt.verifyAsync<{ state: string; verifier: string }>(cookie, {
      secret: this.signingKey(config.clientSecret, GITHUB_STATE_COOKIE),
      audience: GITHUB_STATE_COOKIE,
      algorithms: ['HS256'],
    });
    if (pending.state !== state || !pending.verifier) throw new UnauthorizedException();

    const tokenResponse = await fetch(githubTokenUrl, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.callback,
        code_verifier: pending.verifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const token = tokenResponse.ok ? await tokenResponse.json() as { access_token?: string } : null;
    if (!token?.access_token) throw new UnauthorizedException();

    const identityResponse = await fetch(githubUserUrl, {
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token.access_token}`, 'User-Agent': 'Charghad Preview Admin' },
      signal: AbortSignal.timeout(10_000),
    });
    const identity = identityResponse.ok ? await identityResponse.json() as { id?: number } : null;
    if (!identity || String(identity.id) !== config.ownerId) throw new ForbiddenException();

    return this.jwt.signAsync({}, {
      secret: this.signingKey(config.clientSecret, GITHUB_SESSION_COOKIE),
      audience: GITHUB_SESSION_COOKIE,
      subject: config.ownerId,
      expiresIn: GITHUB_SESSION_TTL_SECONDS,
    });
  }

  async session(cookie?: string) {
    const config = this.config();
    if (!config) throw new NotFoundException();
    if (!cookie) throw new UnauthorizedException();
    try {
      await this.jwt.verifyAsync(cookie, {
        secret: this.signingKey(config.clientSecret, GITHUB_SESSION_COOKIE),
        audience: GITHUB_SESSION_COOKIE,
        subject: config.ownerId,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException();
    }
    return this.auth.createPreviewOwnerSession();
  }
}
