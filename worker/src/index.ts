// 入口。エンドポイントは 7.3.10 以降も足す。
import { handleAppleNotification } from './appleNotification.ts';
import { handleAppleCallback, handleAppleWebLogin } from './appleWeb.ts';
import { handleDeleteAccount } from './deleteAccount.ts';
import { handleLogin, handleLogout, handleLogoutOthers, handleNonce } from './auth.ts';
import { httpsRequiredResponse, isInsecureRequest } from './https.ts';
import { runInactiveAccountDeletion } from './inactiveAccounts.ts';
import { handleClaimUsername, handleGetProfile } from './profile.ts';
import { handlePublicPage, insecurePublicPageRedirect, publicPageTarget } from './publicPage.ts';
import { handlePublish, handleUnpublish } from './publish.ts';
import { handleCreateRequest, handleDeleteRequests, handleListRequests } from './requests.ts';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // 何よりも先に、HTTPSでないリクエストを、中身を見ずに拒否する（src/https.ts）。
    // ただし、公開ページ（7.5）の GET・HEAD だけは、HTTPS の正規のURLへ移す（秘密が無い。理由は src/publicPage.ts）。
    if (isInsecureRequest(request)) return insecurePublicPageRedirect(request) ?? httpsRequiredResponse();

    const { pathname } = new URL(request.url);
    if (pathname === '/auth/nonce') return handleNonce(request, env, Date.now());
    if (pathname === '/auth/login') return handleLogin(request, env, Date.now());
    if (pathname === '/auth/logout') return handleLogout(request, env, Date.now());
    if (pathname === '/auth/logout-others') return handleLogoutOthers(request, env, Date.now());
    if (pathname === '/auth/delete') return handleDeleteAccount(request, env, Date.now());
    if (pathname === '/auth/apple/callback') return handleAppleCallback(request);
    if (pathname === '/auth/apple/notifications') return handleAppleNotification(request, env, Date.now());
    if (pathname === '/auth/apple/login') return handleAppleWebLogin(request, env, Date.now());
    // 公開プロフィール（7.4）。認証が要る。パスの最上位（`me`）は、確保させない名前（src/username.ts）。
    if (pathname === '/me/profile') return handleGetProfile(request, env, Date.now());
    if (pathname === '/me/username') return handleClaimUsername(request, env, Date.now());
    if (pathname === '/me/publish') return handlePublish(request, env, Date.now());
    if (pathname === '/me/unpublish') return handleUnpublish(request, env, Date.now());
    // Requests（7.6）。視聴者の受付（匿名。`requests` は予約語なので、公開ページとぶつからない）と、所有者の読み取り・削除（認証が要る）。
    if (pathname === '/requests') return handleCreateRequest(request, env, Date.now());
    if (pathname === '/me/requests') return handleListRequests(request, env, Date.now());
    if (pathname === '/me/requests/delete') return handleDeleteRequests(request, env, Date.now());
    // 公開ページ（7.5）。`/<username>`。上のパスは、予約語（src/username.ts）なので、公開ページとぶつからない。
    const page = publicPageTarget(pathname);
    if (page !== null) return handlePublicPage(request, env, page);

    return new Response('Not Found', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  },

  // 毎日1回（wrangler.jsonc の triggers.crons）。未使用のアカウントの自動削除（src/inactiveAccounts.ts）。
  // 失敗は投げる（実行が失敗として記録される）。翌日にやり直す（冪等）。
  // `waitUntil` に回さず待つ（失敗が、この実行の失敗として記録される）。
  async scheduled(_controller: ScheduledController, env: Env): Promise<void> {
    await runInactiveAccountDeletion(env.DB, Date.now());
  },
} satisfies ExportedHandler<Env>;
