/// <reference types="node" />
// 公開ページのスクリプトの、Request の受付の動作（7.6）。ブラウザを使わず、描画したHTMLから作った最小のDOM・模擬の fetch・
// 模擬の Turnstile で、スクリプト（PAGE_SCRIPT）を実行する。HTMLの作りとスクリプトの食い違い、送る本文、失敗の扱い、
// トークンが1回きりであること（送ったあと、必ず取り直す）を確かめる。実際の Turnstile・実ブラウザでの確認は、別（docs §8）。
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { describe, it } from 'node:test';
import { PAGE_SCRIPT, renderProfilePage } from '../src/publicPageRender.ts';
import { SNAPSHOT_SCHEMA, type Snapshot } from '../src/snapshot.ts';

const ID_1 = '11111111-1111-4111-8111-111111111111';
const ID_2 = '22222222-2222-4222-8222-222222222222';

const snapshot: Snapshot = {
  schema: SNAPSHOT_SCHEMA,
  version: 1,
  publishedAt: 1,
  profile: { displayName: 'Yu', bio: '' },
  songs: [
    { id: ID_1, title: 'Blue Hour', artist: 'Aoi Lane', publicTags: [], sortOrder: 0 },
    { id: ID_2, title: 'さくら', artist: 'Zed', publicTags: [], sortOrder: 1 },
  ],
};

class El {
  hidden = false;
  disabled = false;
  value = '';
  type = '';
  className = '';
  src = '';
  async = false;
  textContent: string;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  parentNode: El | null = null;
  readonly children: El[] = [];
  readonly tag: string;
  readonly classes: string[];
  private readonly attributes = new Map<string, string>();
  private readonly listeners = new Map<string, Array<() => void>>();
  modalOpened = 0;
  closed = 0;
  constructor(tag: string, classes: string[] = [], textContent = '') {
    this.tag = tag;
    this.classes = classes;
    this.textContent = textContent;
  }
  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  fire(type: string): void {
    for (const listener of this.listeners.get(type) ?? []) listener();
  }
  appendChild(child: El): El {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  showModal(): void {
    this.modalOpened += 1;
  }
  close(): void {
    this.closed += 1;
  }
  private descendants(): El[] {
    return this.children.flatMap((child) => [child, ...child.descendants()]);
  }
  querySelectorAll(selector: string): El[] {
    return this.descendants().filter((node) =>
      selector.startsWith('.') ? node.classes.includes(selector.slice(1)) || node.className === selector.slice(1) : node.tag === selector,
    );
  }
  querySelector(selector: string): El | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }
}

const unescape = (text: string) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

interface FetchCall {
  url: string;
  init: { method: string; credentials: string; cache: string; headers: Record<string, string>; body: string };
}
interface TurnstileOptions {
  sitekey: string;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

function loadPage(options: { responses?: Array<number | 'network'> } = {}) {
  const html = renderProfilePage(snapshot, 'yu_sings', 'en', { siteKey: 'site-key-1' });
  const root = new El('document');
  const head = new El('head');
  const byId = new Map<string, El>();
  const add = (parent: El, node: El, id?: string) => {
    parent.appendChild(node);
    if (id !== undefined) byId.set(id, node);
    return node;
  };

  // 曲の行（HTML から）。見出し（.name）の下に li。
  const groups = html.split('<section class="group">').slice(1).map((section) => {
    const group = add(root, new El('section', ['group']));
    const ul = add(group, new El('ul'));
    const name = /<span class="name">([^<]*)<\/span>/.exec(section) as RegExpExecArray;
    // li の親の親が、見出しを持つ section（スクリプトは li.parentNode.parentNode.querySelector('.name')）。
    add(group, new El('span', ['name'], unescape(name[1] as string)));
    return [...section.matchAll(/<li data-id="([^"]*)"[^>]*><span class="t">([^<]*)<\/span>/g)].map((m) => {
      const li = add(ul, new El('li'));
      li.setAttribute('data-id', m[1] as string);
      add(li, new El('span', ['t'], unescape(m[2] as string)));
      return li;
    });
  });

  // ダイアログ（HTML から。属性を読む）。
  const dialogTag = /<dialog id="rq"([^>]*)>/.exec(html) as RegExpExecArray;
  const dlg = add(root, new El('dialog'), 'rq');
  for (const m of (dialogTag[1] as string).matchAll(/ (data-[a-z-]+)="([^"]*)"/g)) dlg.setAttribute(m[1] as string, unescape(m[2] as string));
  const song = add(dlg, new El('p'), 'rq-song');
  const nick = add(dlg, new El('input'), 'rq-nick');
  const ts = add(dlg, new El('div'), 'rq-ts');
  const msg = add(dlg, new El('p'), 'rq-msg');
  const close = add(dlg, new El('button'), 'rq-close');
  const send = add(dlg, new El('button'), 'rq-send');
  send.disabled = /id="rq-send"[^>]*\sdisabled/.test(html);

  const fetchCalls: FetchCall[] = [];
  const responses = [...(options.responses ?? [])];
  const fakeFetch = (url: string, init: FetchCall['init']) => {
    fetchCalls.push({ url, init });
    const next = responses.shift() ?? 201;
    return next === 'network' ? Promise.reject(new Error('offline')) : Promise.resolve({ status: next });
  };

  const scripts: El[] = [];
  const turnstile = { renders: [] as TurnstileOptions[], resets: 0, rendered: null as El | null };
  const window: { turnstile?: unknown } = {};
  const document = {
    head,
    getElementById: (id: string) => byId.get(id) ?? null,
    querySelectorAll: (selector: string) => root.querySelectorAll(selector),
    createElement: (tag: string) => new El(tag),
  };
  // head.appendChild は、読み込むスクリプトを記録する。
  const originalAppend = head.appendChild.bind(head);
  head.appendChild = (child: El) => {
    scripts.push(child);
    return originalAppend(child);
  };

  vm.runInNewContext(PAGE_SCRIPT, { document, window, fetch: fakeFetch, JSON, String, Array, Promise });

  /** Turnstile のスクリプトの読み込みが終わった（`window.turnstile` が使える）ことにする。 */
  const loadTurnstile = () => {
    window.turnstile = {
      render: (container: El, opts: TurnstileOptions) => {
        turnstile.renders.push(opts);
        turnstile.rendered = container;
        return 'widget-1';
      },
      reset: () => {
        turnstile.resets += 1;
      },
    };
    scripts[scripts.length - 1]!.onload?.();
  };
  const buttons = () => root.querySelectorAll('li').map((li) => li.children.find((child) => child.tag === 'button') as El);
  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
  return { groups, dlg, song, nick, ts, msg, close, send, fetchCalls, scripts, turnstile, window, loadTurnstile, buttons, flush };
}

describe('公開ページのスクリプト（Request の受付）', () => {
  it('曲の行ごとに「Request」ボタンを足す（aria-label に曲名）。受付を閉じたページ（ダイアログ無し）では、何も足さない', () => {
    const p = loadPage();
    const buttons = p.buttons();
    assert.equal(buttons.length, 2);
    assert.deepEqual(buttons.map((b) => b.textContent), ['Request', 'Request']);
    assert.deepEqual(buttons.map((b) => b.getAttribute('aria-label')), ['Request: Blue Hour', 'Request: さくら']);
    assert.equal(buttons[0]!.type, 'button');
    assert.equal(buttons[0]!.className, 'rq');
    assert.equal(p.send.disabled, true);

    // 受付を閉じたページの HTML には、ダイアログが無い（スクリプトは何もしない。検索だけ）。
    const closedHtml = renderProfilePage(snapshot, 'yu_sings', 'en');
    assert.equal(closedHtml.includes('id="rq"'), false);
    const root = new El('document');
    root.appendChild(new El('li'));
    vm.runInNewContext(PAGE_SCRIPT, { document: { getElementById: () => null, querySelectorAll: (s: string) => root.querySelectorAll(s) }, String, Array });
  });

  it('ボタンを押すと、その曲のダイアログを開き、Turnstile を読み込む（ふだんの閲覧では、読み込まない）', () => {
    const p = loadPage();
    assert.equal(p.scripts.length, 0, '押すまでは、外へ何も読みに行かない');
    p.buttons()[1]!.fire('click');
    assert.equal(p.dlg.modalOpened, 1);
    assert.equal(p.song.textContent, 'さくら / Zed');
    assert.equal(p.scripts.length, 1);
    const script = p.scripts[0]!;
    assert.equal(script.tag, 'script');
    assert.equal(script.src, 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    assert.equal(script.async, true);
    assert.equal(p.send.disabled, true, 'トークンが得られるまでは送れない');

    p.loadTurnstile();
    assert.equal(p.turnstile.renders.length, 1);
    const options = p.turnstile.renders[0]!;
    assert.equal(options.sitekey, 'site-key-1');
    assert.equal(p.turnstile.rendered, p.ts);
    options.callback('token-1');
    assert.equal(p.send.disabled, false);
    options['expired-callback']();
    assert.equal(p.send.disabled, true);
  });

  it('送る: 本文はユーザー名・曲のID・ニックネーム・トークンだけ。Cookie は付けない。成功したら、お礼を出して、同じ内容を続けて送れない', async () => {
    const p = loadPage({ responses: [201] });
    p.buttons()[0]!.fire('click');
    p.loadTurnstile();
    p.nick.value = '  Hana ';
    p.turnstile.renders[0]!.callback('token-1');
    p.send.fire('click');
    p.send.fire('click'); // 連打しても、1回だけ
    await p.flush();

    assert.equal(p.fetchCalls.length, 1);
    const call = p.fetchCalls[0]!;
    assert.equal(call.url, '/requests');
    assert.equal(call.init.method, 'POST');
    assert.equal(call.init.credentials, 'omit');
    assert.equal(call.init.cache, 'no-store');
    // 別の実行環境（vm）で作られたオブジェクトなので、写してから比べる。
    assert.deepEqual({ ...call.init.headers }, { 'content-type': 'application/json' });
    assert.deepEqual(JSON.parse(call.init.body), { username: 'yu_sings', songId: ID_1, nickname: '  Hana ', token: 'token-1' });
    assert.equal(p.msg.textContent, 'Request sent. Thank you!');
    assert.equal(p.send.disabled, true);
    // トークンは1回きり。送ったあとの、同じトークンでの再送はできない。
    p.send.fire('click');
    await p.flush();
    assert.equal(p.fetchCalls.length, 1);
  });

  it('失敗の分け方: 403 は確認の失敗、404・409 は受付を閉じている、そのほか・通信の失敗は送れなかった。どれも、トークンを取り直す', async () => {
    const expected: Array<[number | 'network', string]> = [
      [403, 'Verification failed. Please try again.'],
      [404, "This page isn't accepting requests right now."],
      [409, "This page isn't accepting requests right now."],
      [503, "Couldn't send your request. Please try again."],
      [400, "Couldn't send your request. Please try again."],
      ['network', "Couldn't send your request. Please try again."],
    ];
    for (const [status, message] of expected) {
      const p = loadPage({ responses: [status] });
      p.buttons()[0]!.fire('click');
      p.loadTurnstile();
      p.turnstile.renders[0]!.callback('token-x');
      p.send.fire('click');
      await p.flush();
      assert.equal(p.msg.textContent, message, String(status));
      assert.equal(p.turnstile.resets, 1, `${String(status)}: ウィジェットを取り直す`);
      assert.equal(p.send.disabled, true, `${String(status)}: 新しいトークンまで、送れない`);
      p.turnstile.renders[0]!.callback('token-y');
      assert.equal(p.send.disabled, false, `${String(status)}: 取り直したら、もう一度送れる`);
    }
  });

  it('2回目に開いたとき: Turnstile を読み込み直さず、ウィジェットを取り直す。前の結果の表示は消える', async () => {
    const p = loadPage({ responses: [201] });
    p.buttons()[0]!.fire('click');
    p.loadTurnstile();
    p.turnstile.renders[0]!.callback('token-1');
    p.send.fire('click');
    await p.flush();
    assert.equal(p.msg.textContent, 'Request sent. Thank you!');

    p.buttons()[1]!.fire('click');
    assert.equal(p.scripts.length, 1, 'スクリプトは読み込み直さない');
    assert.equal(p.turnstile.renders.length, 1, 'ウィジェットは作り直さず、取り直す');
    assert.equal(p.turnstile.resets, 1);
    assert.equal(p.msg.textContent, '');
    assert.equal(p.send.disabled, true);
    assert.equal(p.song.textContent, 'さくら / Zed');
    p.turnstile.renders[0]!.callback('token-2');
    p.send.fire('click');
    await p.flush();
    assert.equal(JSON.parse(p.fetchCalls[1]!.init.body).songId, ID_2);
  });

  it('Turnstile を読み込めなければ、送れなかった旨を出し、開き直せば、もう一度読み込む', () => {
    const p = loadPage();
    p.buttons()[0]!.fire('click');
    p.scripts[0]!.onerror?.();
    assert.equal(p.msg.textContent, "Couldn't send your request. Please try again.");
    assert.equal(p.send.disabled, true);
    p.buttons()[0]!.fire('click');
    assert.equal(p.scripts.length, 2);
  });

  it('Turnstile 自身のエラー（error-callback）も、送れなかった旨を出す。閉じるボタンはダイアログを閉じる', () => {
    const p = loadPage();
    p.buttons()[0]!.fire('click');
    p.loadTurnstile();
    p.turnstile.renders[0]!['error-callback']();
    assert.equal(p.msg.textContent, "Couldn't send your request. Please try again.");
    p.close.fire('click');
    assert.equal(p.dlg.closed, 1);
  });
});
