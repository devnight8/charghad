import { Controller, Get, Header, Headers, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  GITHUB_SESSION_COOKIE, GITHUB_SESSION_TTL_SECONDS, GITHUB_STATE_COOKIE,
  GITHUB_STATE_TTL_SECONDS, PREVIEW_GITHUB_PATH, PreviewGitHubService,
} from './preview-github.service';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: PREVIEW_GITHUB_PATH,
};

function readCookie(header: string | undefined, name: string) {
  const prefix = `${name}=`;
  return header?.split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix))?.slice(prefix.length);
}

@Controller('auth/preview-github')
export class PreviewGitHubController {
  constructor(private readonly github: PreviewGitHubService) {}

  @Get('status')
  @Header('Cache-Control', 'no-store')
  status() {
    return { enabled: this.github.enabled };
  }

  @Get('start')
  async start(@Res() res: Response) {
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    const { destination, cookie } = await this.github.start();
    res.cookie(GITHUB_STATE_COOKIE, cookie, { ...cookieOptions, maxAge: GITHUB_STATE_TTL_SECONDS * 1000 });
    res.redirect(destination);
  }

  @Get('callback')
  async callback(
    @Query('code') code: unknown,
    @Query('state') state: unknown,
    @Headers('cookie') cookies: string | undefined,
    @Res() res: Response,
  ) {
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    res.clearCookie(GITHUB_STATE_COOKIE, cookieOptions);
    res.clearCookie(GITHUB_SESSION_COOKIE, cookieOptions);
    try {
      const session = await this.github.complete(code, state, readCookie(cookies, GITHUB_STATE_COOKIE));
      res.cookie(GITHUB_SESSION_COOKIE, session, { ...cookieOptions, maxAge: GITHUB_SESSION_TTL_SECONDS * 1000 });
      res.redirect('/admin/github');
    } catch {
      res.redirect('/admin/github?error=denied');
    }
  }

  @Post('session')
  @Header('Cache-Control', 'no-store')
  async session(@Headers('cookie') cookies: string | undefined, @Res({ passthrough: true }) res: Response) {
    res.clearCookie(GITHUB_SESSION_COOKIE, cookieOptions);
    return this.github.session(readCookie(cookies, GITHUB_SESSION_COOKIE));
  }
}
