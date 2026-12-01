/// <reference types="node" />
// 公開ページのスクリプトの、Request の受付の動作（7.6）。ブラウザを使わず、描画したHTMLから作った最小のDOM・模擬の fetch・
// 模擬の Turnstile で、スクリプト（PAGE_SCRIPT）を実行する。HTMLの作りとスクリプトの食い違い、送る本文、失敗の扱い、
// トークンが1回きりであること（送ったあと、必ず取り直す）を確かめる。実際の Turnstile・実ブラウザでの確認は、別（docs §8）。
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { describe, it } from 'node:test';
import { PAGE_SCRIPT, renderProfilePage } from '../src/publicPageRender.ts';
import { REQUEST_ANIMALS, REQUEST_COLORS } from '../src/requestNickname.ts';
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
  name = '';
  checked = false;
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

const DAY = 24 * 60 * 60 * 1000;
const T0 = 1_800_000_000_000;

/** localStorage の模擬。`broken` は、ブラウザが保存を許さない（読み書きとも例外）状態。 */
function makeStorage(broken = false) {
  const data = new Map<string, string>();
  const check = () => {
    if (broken) throw new Error('blocked');
  };
  return {
    data,
    get length() {
      check();
      return data.size;
    },
    key: (index: number) => {
      check();
      return [...data.keys()][index] ?? null;
    },
    getItem: (key: string) => {
      check();
      return data.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      check();
      data.set(key, value);
    },
    removeItem: (key: string) => {
      check();
      data.delete(key);
    },
  };
}

function loadPage(
  options: { responses?: Array<number | 'network'>; storage?: ReturnType<typeof makeStorage>; clock?: { now: number } } = {},
) {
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
  // 動物・色のラジオボタン（HTML から。name と value を読む）。
  const radios = [...html.matchAll(/<input type="radio" name="([^"]*)" value="([^"]*)">/g)].map((m) => {
    const input = add(dlg, new El('input'));
    input.type = 'radio';
    input.name = m[1] as string;
    input.value = m[2] as string;
    return input;
  });
  const clr = add(dlg, new El('button'), 'rq-clr');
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
  const storage = options.storage ?? makeStorage();
  const clock = options.clock ?? { now: T0 };
  const window: { turnstile?: unknown; localStorage?: unknown } = { localStorage: storage };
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

  vm.runInNewContext(PAGE_SCRIPT, { document, window, fetch: fakeFetch, JSON, String, Array, Promise, Date: { now: () => clock.now } });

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
  /** 動物・色を選ぶ（同じ name の中では、1つだけ選ばれる。ブラウザのラジオボタンと同じ）。 */
  const choose = (name: string, value: string) => {
    for (const radio of radios) if (radio.name === name) radio.checked = radio.value === value;
  };
  return { groups, dlg, song, radios, choose, clr, ts, msg, close, send, fetchCalls, scripts, turnstile, window, storage, clock, loadTurnstile, buttons, flush };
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

  it('送る: 本文はユーザー名・曲のID・ニックネーム（動物と色）・トークンだけ。Cookie は付けない。成功したら、お礼を出して、同じ内容を続けて送れない', async () => {
    const p = loadPage({ responses: [201] });
    p.buttons()[0]!.fire('click');
    p.loadTurnstile();
    p.choose('rq-a', 'fox');
    p.choose('rq-c', 'red');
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
    assert.deepEqual(JSON.parse(call.init.body), { username: 'yu_sings', songId: ID_1, nickname: 'fox:red', token: 'token-1' });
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

  it('名前（動物と色）は、選んだものだけを「動物:色」で送る。選ばなければ空（匿名）。「選択を外す」で戻せる', async () => {
    const cases: Array<[Array<[string, string]>, string]> = [
      [[], ''],
      [[['rq-a', 'fox']], 'fox:'],
      [[['rq-c', 'red']], ':red'],
      [[['rq-a', 'fox'], ['rq-c', 'red']], 'fox:red'],
      [[['rq-a', 'fox'], ['rq-a', 'owl'], ['rq-c', 'blue']], 'owl:blue'], // 同じ組の選び直しは、あとのものだけ
    ];
    for (const [picks, expected] of cases) {
      const p = loadPage({ responses: [201] });
      p.buttons()[0]!.fire('click');
      p.loadTurnstile();
      for (const [name, value] of picks) p.choose(name, value);
      p.turnstile.renders[0]!.callback('token-1');
      p.send.fire('click');
      await p.flush();
      assert.equal(JSON.parse(p.fetchCalls[0]!.init.body).nickname, expected, JSON.stringify(picks));
    }
    const p = loadPage({ responses: [201] });
    p.buttons()[0]!.fire('click');
    p.loadTurnstile();
    p.choose('rq-a', 'fox');
    p.choose('rq-c', 'red');
    p.clr.fire('click');
    assert.deepEqual(p.radios.filter((radio) => radio.checked), []);
    p.turnstile.renders[0]!.callback('token-1');
    p.send.fire('click');
    await p.flush();
    assert.equal(JSON.parse(p.fetchCalls[0]!.init.body).nickname, '');
  });

  it('ダイアログの選択肢は、許可リストの動物・色と同じ並びで、自由入力の欄は無い。英語・日本語とも、読み上げの名前がある', () => {
    for (const lang of ['en', 'ja'] as const) {
      const html = renderProfilePage(snapshot, 'yu_sings', lang, { siteKey: 'site-key-1' });
      const values = (name: string) =>
        [...html.matchAll(new RegExp(`<input type="radio" name="${name}" value="([^"]*)">`, 'g'))].map((m) => m[1]);
      assert.deepEqual(values('rq-a'), REQUEST_ANIMALS.map((animal) => animal.id));
      assert.deepEqual(values('rq-c'), REQUEST_COLORS.map((color) => color.id));
      assert.equal(html.includes('type="text"'), false, '視聴者の自由入力の欄を置かない');
      assert.equal(html.includes('rq-nick'), false);
      for (const animal of REQUEST_ANIMALS) {
        assert.ok(html.includes(`<span class="em" aria-hidden="true">${animal.emoji}</span><span class="sr">${animal[lang]}</span>`), animal.id);
      }
      for (const color of REQUEST_COLORS) {
        assert.ok(html.includes(`<span class="sw c-${color.id}"></span><span class="sr">${color[lang]}</span>`), color.id);
      }
    }
  });

  describe('連打対策（送った曲を、この端末に覚えて、押せなくする）', () => {
    const sendFirst = async (p: ReturnType<typeof loadPage>) => {
      p.buttons()[0]!.fire('click');
      p.loadTurnstile();
      p.turnstile.renders[0]!.callback('token-1');
      p.send.fire('click');
      await p.flush();
    };

    it('送れたら、その曲のボタンを「Requested」にして押せなくする（ほかの曲は押せる）。開こうとしても開かない', async () => {
      const p = loadPage({ responses: [201] });
      await sendFirst(p);
      const [first, second] = p.buttons() as [El, El];
      assert.equal(first.disabled, true);
      assert.equal(first.textContent, 'Requested');
      assert.equal(first.getAttribute('aria-label'), 'Requested: Blue Hour');
      assert.equal(second.disabled, false);
      assert.equal(second.textContent, 'Request');
      const opened = p.dlg.modalOpened;
      first.fire('click');
      assert.equal(p.dlg.modalOpened, opened, '押せない曲は、開かない');
    });

    it('覚えるのは、曲のIDと時刻だけ。キーはユーザー名ごと（localStorage。Cookie は使わない）。サーバーへは送らない', async () => {
      const p = loadPage({ responses: [201] });
      await sendFirst(p);
      assert.deepEqual([...p.storage.data.keys()], ['sfrq:yu_sings']);
      assert.deepEqual(JSON.parse(p.storage.data.get('sfrq:yu_sings') as string), { [ID_1]: T0 });
      assert.equal(p.fetchCalls.length, 1);
      assert.equal(p.fetchCalls[0]!.init.body.includes('sfrq'), false);
    });

    it('ページを開き直しても、24時間は、押せないまま。24時間たつと、また押せる', async () => {
      const first = loadPage({ responses: [201] });
      await sendFirst(first);
      const again = (now: number) => loadPage({ storage: first.storage, clock: { now } });

      assert.deepEqual(again(T0 + 60_000).buttons().map((b) => b.disabled), [true, false]);
      assert.deepEqual(again(T0 + DAY - 1).buttons().map((b) => b.disabled), [true, false]);
      const expired = again(T0 + DAY);
      assert.deepEqual(expired.buttons().map((b) => b.disabled), [false, false]);
      assert.equal(expired.buttons()[0]!.textContent, 'Request');
    });

    it('送れなかったとき（403・通信の失敗など）は、覚えない。押せるまま', async () => {
      for (const status of [403, 404, 409, 503, 'network'] as const) {
        const p = loadPage({ responses: [status] });
        await sendFirst(p);
        assert.equal(p.buttons()[0]!.disabled, false, String(status));
        assert.equal(p.storage.data.size, 0, String(status));
      }
    });

    it('保存が許されないブラウザ（読み書きとも例外）でも、動く。そのページを開いている間だけ、押せなくする', async () => {
      const storage = makeStorage(true);
      const p = loadPage({ responses: [201], storage });
      await sendFirst(p);
      assert.equal(p.msg.textContent, 'Request sent. Thank you!');
      assert.equal(p.buttons()[0]!.disabled, true);
      assert.equal(storage.data.size, 0);
      assert.equal(loadPage({ storage }).buttons()[0]!.disabled, false, '開き直せば、覚えていない');
    });

    it('壊れた・怪しい保存の値は、無視する（例外にしない）。未来の時刻・数でない値・配列・JSONでない文字列', () => {
      const bad = ['not json', '[1,2]', 'null', '"x"', '12', JSON.stringify({ [ID_1]: 'x' }), JSON.stringify({ [ID_1]: T0 + DAY }), JSON.stringify({ [ID_1]: null })];
      for (const value of bad) {
        const storage = makeStorage();
        storage.data.set('sfrq:yu_sings', value);
        const p = loadPage({ storage });
        assert.deepEqual(p.buttons().map((b) => b.disabled), [false, false], value);
      }
    });

    it('別のユーザーのページの記録は、混ざらない', async () => {
      const storage = makeStorage();
      storage.data.set('sfrq:someone_else', JSON.stringify({ [ID_1]: T0 }));
      assert.deepEqual(loadPage({ storage }).buttons().map((b) => b.disabled), [false, false]);
    });

    it('送っている間に別の曲を開いても、「送った曲」に印を付ける。開いた曲のダイアログの状態は、変えない', async () => {
      const p = loadPage({ responses: [201] });
      p.buttons()[0]!.fire('click');
      p.loadTurnstile();
      p.turnstile.renders[0]!.callback('token-1');
      p.send.fire('click'); // 送信中
      p.buttons()[1]!.fire('click'); // 別の曲を開く（応答の前）
      await p.flush();
      assert.deepEqual(p.buttons().map((b) => b.disabled), [true, false]);
      assert.deepEqual(JSON.parse(p.storage.data.get('sfrq:yu_sings') as string), { [ID_1]: T0 });
      assert.equal(p.msg.textContent, '', '開いた曲のダイアログに、前の結果を出さない');
      assert.equal(p.song.textContent, 'さくら / Zed');
    });

    it('送っている間は、その曲のボタンを押せなくする。閉じて開き直しても、二重には送れない。応答のあとは、成功なら「Requested」、失敗なら押せる', async () => {
      for (const [status, disabledAfter] of [[201, true], [503, false]] as const) {
        const p = loadPage({ responses: [status] });
        p.buttons()[0]!.fire('click');
        p.loadTurnstile();
        p.turnstile.renders[0]!.callback('token-1');
        p.send.fire('click'); // 送信中
        assert.equal(p.buttons()[0]!.disabled, true, '送信中は押せない');
        assert.equal(p.buttons()[1]!.disabled, false);
        p.close.fire('click');
        const opened = p.dlg.modalOpened;
        p.buttons()[0]!.fire('click'); // 応答の前に、同じ曲を開き直そうとする
        assert.equal(p.dlg.modalOpened, opened, '送信中の曲は、開かない');
        assert.equal(p.turnstile.resets, 0, 'トークンを取り直さない（二重に送れない）');
        await p.flush();
        assert.equal(p.fetchCalls.length, 1, String(status));
        assert.equal(p.buttons()[0]!.disabled, disabledAfter, String(status));
      }
    });

    it('開かない場合（押せない曲）は、開いている曲の状態を書き換えない', async () => {
      const p = loadPage({ responses: [201] });
      await sendFirst(p);
      p.buttons()[1]!.fire('click'); // さくら を開いている
      p.buttons()[0]!.fire('click'); // 送った曲（押せない）を押そうとする
      p.loadTurnstile();
      p.turnstile.renders[0]!.callback('token-2');
      p.send.fire('click');
      await p.flush();
      assert.equal(JSON.parse(p.fetchCalls[1]!.init.body).songId, ID_2, '開いている曲のまま');
    });

    describe('24時間たった記録は、ブラウザからも消す（読み込み時に、sfrq: のキーをすべて掃除）', () => {
      const entries = (storage: ReturnType<typeof makeStorage>) =>
        Object.fromEntries([...storage.data.entries()].map(([key, value]) => [key, value]));

      it('期限切れだけを落として書き戻す。残りがなければ、キーごと消す。ほかのキー（sfrq: でないもの）には触れない', () => {
        const storage = makeStorage();
        storage.data.set('sfrq:yu_sings', JSON.stringify({ [ID_1]: T0 - DAY - 1, [ID_2]: T0 - 1000 }));
        storage.data.set('sfrq:someone_else', JSON.stringify({ [ID_1]: T0 - DAY }));
        storage.data.set('sfrq:only_valid', JSON.stringify({ [ID_1]: T0 - 5 }));
        storage.data.set('sfrq:broken', 'not json');
        storage.data.set('unrelated', 'keep');
        const p = loadPage({ storage });
        assert.deepEqual(entries(storage), {
          'sfrq:yu_sings': JSON.stringify({ [ID_2]: T0 - 1000 }),
          'sfrq:only_valid': JSON.stringify({ [ID_1]: T0 - 5 }),
          unrelated: 'keep',
        });
        assert.deepEqual(p.buttons().map((b) => b.disabled), [false, true]);
      });

      it('送れた直後は、ほかの持ち主の有効な記録を残したまま、この持ち主の分を足す', async () => {
        const storage = makeStorage();
        storage.data.set('sfrq:someone_else', JSON.stringify({ [ID_2]: T0 - 5 }));
        const p = loadPage({ storage, responses: [201] });
        await sendFirst(p);
        assert.deepEqual(JSON.parse(storage.data.get('sfrq:someone_else') as string), { [ID_2]: T0 - 5 });
        assert.deepEqual(JSON.parse(storage.data.get('sfrq:yu_sings') as string), { [ID_1]: T0 });
      });

      it('保存が許されないブラウザでは、掃除も例外にしない', () => {
        assert.doesNotThrow(() => loadPage({ storage: makeStorage(true) }));
      });
    });
  });
});
