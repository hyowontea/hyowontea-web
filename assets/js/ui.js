/* =========================================================
   assets/js/ui.js — 효원다회 화면 공통 도구
   v7  2026-12-05
   ─────────────────────────────────────────────────────────
   v7 변경점 — 알림(토스트)을 조용하게
   ★ 짙은 녹색 상자 · 테두리 · 그림자를 모두 없앴습니다.
     한지색 바탕에 글자만 얹은 얇은 쪽지로 바뀝니다.
   ★ 솟아오르는 거리를 10px → 4px 로, 시간을 .25s → .4s 로
     늘려 '튀어나오는' 느낌을 없앴습니다.
   ★ 머무는 시간 : 알림 1.6초 · 주의 2.8초 · 오류 3.4초
   ★ 같은 말이 연달아 오면 쌓지 않고 시간만 늘립니다.
     한 번에 최대 두 개까지만 남습니다.
   ★ 성공 알림은 소리 없이 지나가도 되는 것이므로
     글자색을 본문과 같은 먹색으로 두고, 왼쪽 3px 선으로만
     구분합니다. (오류는 흙빛)
   ★ 자리를 옮기고 싶으면 아래 TOAST_AT 한 줄만 고치면 됩니다.

   v6 에서 이어오는 것
   · [사진왼쪽] … [끝] 좌우 칸 조판
   · 조판 정규식에 백슬래시-대괄호를 쓰지 않습니다
   · [2단] [3단] [박스] [머리글] ↔ [두단] [세단] [상자] [강조]
   · HW.VER 로 올바른 파일인지 바로 확인
   ========================================================= */
(function (global) {
  'use strict';

  const VER = 'ui-7';

  /* ---------- 기본 ---------- */
  const qs  = (s, r) => (r || document).querySelector(s);
  const qsa = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* DB에서 온 글자는 반드시 이걸 거쳐 화면에 넣습니다 */
  function esc(v) {
    if (v === null || v === undefined) return '';
    return String(v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* 속성(placeholder, title 등) 전용 — 줄바꿈까지 제거합니다 */
  function escAttr(v) {
    return esc(v).replace(/\r?\n/g, ' ');
  }
  function nl2br(v) { return esc(v).replace(/\n/g, '<br>'); }

  /* ---------- 미디어 ---------- */
  const VIDEO_EXT = ['.mp4', '.webm', '.ogg', '.mov', '.m4v'];
  function isVideo(url) {
    if (!url) return false;
    const clean = String(url).split('?')[0].split('#')[0].toLowerCase();
    return VIDEO_EXT.some(e => clean.endsWith(e));
  }
  /* 이미지든 영상이든 알아서 올바른 태그로 */
  function media(url, cls, style, alt) {
    if (!url) return '';
    const c = escAttr(cls || ''), s = escAttr(style || ''), u = escAttr(url);
    return isVideo(url)
      ? `<video src="${u}" class="${c}" style="${s}" autoplay muted loop playsinline></video>`
      : `<img src="${u}" class="${c}" style="${s}" alt="${escAttr(alt || '')}" loading="lazy">`;
  }

  /* ---------- 날짜 ---------- */
  function ymd(d) {
    const x = (d instanceof Date) ? d : new Date(d);
    if (isNaN(x)) return '';
    const p = n => String(n).padStart(2, '0');
    return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
  }
  function korDate(s) {
    if (!s) return '';
    const d = new Date(s);
    if (isNaN(d)) return esc(s);
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  }
  function hm(t) {
    if (!t) return '';
    const s = String(t);
    return /^\d{2}:\d{2}/.test(s) ? s.slice(0, 5) : esc(s);
  }

  /* ---------- site_values 자동 치환 ----------
     <span data-sv="club.years">40</span>
     <a data-sv-attr="href:contact.insta">인스타</a>
     <a data-sv-if="recruit.link">신청하기</a>   ← 값이 비면 숨김
  --------------------------------------------- */
  function applyValues(map) {
    if (!map) return;
    qsa('[data-sv]').forEach(el => {
      const v = map[el.dataset.sv];
      if (v !== undefined && v !== null && v !== '') el.textContent = v;
    });
    qsa('[data-sv-attr]').forEach(el => {
      el.dataset.svAttr.split(';').forEach(pair => {
        const [attr, key] = pair.split(':').map(s => s.trim());
        const v = map[key];
        if (attr && v) el.setAttribute(attr, v);
      });
    });
    qsa('[data-sv-if]').forEach(el => {
      if (!map[el.dataset.svIf]) el.style.display = 'none';
    });
  }
  async function initValues() {
    try { applyValues(await global.HW.api.values()); }
    catch (e) { console.warn('[HW] site_values 로드 실패', e); }
  }

  /* ---------- 모바일 드로어 ---------- */
  function drawer() {
    const d = qs('#mobileDrawer'), o = qs('#drawerOverlay');
    if (!d || !o) return;
    d.classList.toggle('open');
    o.classList.toggle('open');
    document.body.style.overflow = d.classList.contains('open') ? 'hidden' : '';
  }

  /* =========================================================
     알림 — 조용한 쪽지
     ─────────────────────────────────────────────────────────
     쓰는 법은 전과 같습니다.
       HW.okMsg('저장되었습니다')
       HW.toast('노출 기간을 확인해 주세요', 'warn')
       HW.errMsg(err)

     자리를 옮기고 싶으시면 TOAST_AT 만 고치세요.
       'bottom-center' · 'bottom-right' · 'bottom-left'
     (차 도감·다구 페이지는 오른쪽 아래에 떠 있는 단추가 있어
      기본값을 가운데로 두었습니다)
     ========================================================= */
  const TOAST_AT = 'bottom-center';

  const TOAST_MS = { '': 1600, ok: 1600, warn: 2800, err: 3400 };
  const TOAST_MAX = 2;                 /* 한 번에 남는 최대 개수 */

  let toastBox = null;

  function toastInit() {
    if (toastBox && document.body.contains(toastBox)) return true;
    if (!document.body) return false;

    if (!document.getElementById('hw-toast-style')) {
      const st = document.createElement('style');
      st.id = 'hw-toast-style';
      st.textContent = `
        #hw-toast-box{
          position:fixed; z-index:9999; display:flex; flex-direction:column;
          gap:5px; pointer-events:none;
          padding:0 0 clamp(14px,2.2vw,26px);
          max-width:min(90vw,460px);
        }
        #hw-toast-box.at-bottom-center{
          left:50%; bottom:0; transform:translateX(-50%); align-items:center;
        }
        #hw-toast-box.at-bottom-right{
          right:clamp(14px,2.2vw,28px); bottom:0; align-items:flex-end;
        }
        #hw-toast-box.at-bottom-left{
          left:clamp(14px,2.2vw,28px); bottom:0; align-items:flex-start;
        }

        /* 상자가 아니라 '한지 쪽지' 로 보이게 합니다.
           테두리·그림자·둥근 모서리 모두 없습니다. */
        .hw-toast{
          pointer-events:auto;
          display:flex; align-items:flex-start; gap:9px;
          padding:7px 14px 7px 11px;
          background:rgba(242,238,227,.88);
          -webkit-backdrop-filter:saturate(1.1) blur(7px);
          backdrop-filter:saturate(1.1) blur(7px);
          border:none; border-radius:0; box-shadow:none;
          font-family:inherit; font-size:.78rem; font-weight:400;
          letter-spacing:.05em; line-height:1.7;
          color:#3c443c;
          text-align:left; word-break:keep-all;
          opacity:0; transform:translateY(4px);
          transition:opacity .4s ease, transform .4s ease;
        }
        /* 종류 표시는 왼쪽 3px 선 하나로만 */
        .hw-toast::before{
          content:''; flex:none; width:3px; align-self:stretch;
          min-height:1.1em; background:#1e3028; opacity:.45;
        }
        .hw-toast.show{ opacity:1; transform:translateY(0) }
        .hw-toast.gone{ opacity:0; transform:translateY(-2px) }

        .hw-toast.warn{ color:#6f5f32 }
        .hw-toast.warn::before{ background:#7a6836; opacity:.8 }
        .hw-toast.err{ color:#7d5236 }
        .hw-toast.err::before{ background:#8a5a3c; opacity:.9 }

        @media(max-width:768px){
          #hw-toast-box{ max-width:calc(100vw - 32px) }
          .hw-toast{ font-size:.76rem; padding:7px 12px 7px 10px }
        }
        @media (prefers-reduced-motion:reduce){
          .hw-toast{ transition:opacity .15s linear }
          .hw-toast,.hw-toast.show,.hw-toast.gone{ transform:none }
        }`;
      document.head.appendChild(st);
    }

    toastBox = document.createElement('div');
    toastBox.id = 'hw-toast-box';
    toastBox.className = 'at-' + TOAST_AT;
    toastBox.setAttribute('role', 'status');
    toastBox.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastBox);
    return true;
  }

  function toastRemove(el) {
    if (!el || el.dataset.gone) return;
    el.dataset.gone = '1';
    el.classList.remove('show');
    el.classList.add('gone');
    setTimeout(() => el.remove(), 420);
  }

  function toast(msg, type) {
    const text = (msg === null || msg === undefined) ? '' : String(msg).trim();
    if (!text) return;
    if (!toastInit()) return;

    const kind = (type === 'err' || type === 'warn') ? type : '';
    const life = TOAST_MS[kind] || TOAST_MS[''];

    /* 같은 말이 또 오면 새로 띄우지 않고 시간만 늘립니다 */
    const same = Array.prototype.find.call(
      toastBox.children,
      el => !el.dataset.gone && el.dataset.msg === text && el.dataset.kind === kind
    );
    if (same) {
      clearTimeout(Number(same.dataset.timer));
      same.dataset.timer = String(setTimeout(() => toastRemove(same), life));
      return;
    }

    const el = document.createElement('div');
    el.className = 'hw-toast ' + kind;
    el.dataset.msg = text;
    el.dataset.kind = kind;
    el.textContent = text;
    toastBox.appendChild(el);

    /* 너무 많이 쌓이지 않게 오래된 것부터 치웁니다 */
    const live = Array.prototype.filter.call(toastBox.children, x => !x.dataset.gone);
    while (live.length > TOAST_MAX) toastRemove(live.shift());

    requestAnimationFrame(() => el.classList.add('show'));
    el.dataset.timer = String(setTimeout(() => toastRemove(el), life));

    /* 눌러서 바로 닫을 수도 있습니다 */
    el.addEventListener('click', () => {
      clearTimeout(Number(el.dataset.timer));
      toastRemove(el);
    });
  }

  const okMsg  = m => toast(m, '');
  const errMsg = e => toast((e && e.message) ? e.message : String(e), 'err');

  /* ---------- 로딩 / 빈 상태 ---------- */
  const MSG_STYLE = 'padding:40px;text-align:center;font-size:.88rem;' +
                    'letter-spacing:.04em;color:var(--sumi,#5a6158);grid-column:1/-1;';
  function loading(el, text) {
    if (el) el.innerHTML = `<p style="${MSG_STYLE}">${esc(text || '불러오는 중…')}</p>`;
  }
  function empty(el, text) {
    if (el) el.innerHTML = `<p style="${MSG_STYLE}">${esc(text || '등록된 내용이 없습니다.')}</p>`;
  }

  /* ---------- 파일 업로드 input 연결 ----------
     <input type="file" onchange="HW.pickFile(this,'tea-img','tea')">
     (집행부 화면은 data-upto 방식으로 바뀌었지만 이 함수는 그대로 씁니다)
  --------------------------------------------- */
  async function pickFile(input, targetId, folder) {
    const f = input && input.files && input.files[0];
    if (!f) return;
    const url = document.getElementById(targetId);
    if (!url) { errMsg(new Error('입력칸을 찾지 못했습니다 (' + targetId + ')')); return; }
    toast('올리는 중…');
    try {
      url.value = await global.HW.api.upload(f, folder);
      okMsg('올렸습니다 — 저장을 눌러주세요');
    } catch (e) { errMsg(e); }
    input.value = '';
  }

  /* ---------- 영상 임베드 (YouTube · Vimeo · 직접 파일) ---------- */
  function ytId(url){
    const s = String(url || '');
    const m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
    return m ? m[1] : null;
  }
  function vimeoId(url){
    const m = String(url || '').match(/vimeo\.com\/(?:video\/)?(\d+)/);
    return m ? m[1] : null;
  }
  /* 어떤 주소든 알맞은 태그로 돌려줍니다 */
  function embed(url, cls, style, alt){
    if (!url) return '';
    const c = escAttr(cls || ''), s = escAttr(style || '');
    const y = ytId(url);
    if (y) return `<div class="hw-embed ${c}" style="${s}"><iframe
        src="https://www.youtube-nocookie.com/embed/${escAttr(y)}?rel=0"
        title="${escAttr(alt || '영상')}" loading="lazy" allowfullscreen
        allow="accelerometer;autoplay;clipboard-write;encrypted-media;picture-in-picture"
        referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
    const v = vimeoId(url);
    if (v) return `<div class="hw-embed ${c}" style="${s}"><iframe
        src="https://player.vimeo.com/video/${escAttr(v)}" title="${escAttr(alt || '영상')}"
        loading="lazy" allowfullscreen allow="autoplay;picture-in-picture"></iframe></div>`;
    if (isVideo(url)) return `<video src="${escAttr(url)}" class="${c}" style="${s}"
        controls playsinline preload="metadata"></video>`;
    return media(url, cls, style, alt);
  }
  function isEmbeddable(url){ return !!(ytId(url) || vimeoId(url) || isVideo(url)); }

  /* =========================================================
     신문식 조판 — 본문에 적은 표시를 보고 배치를 잡습니다

     ## 소제목              ### 작은 제목
     ---                    가로 구분선
     > 문장                 인용문
     **굵게**               굵은 글씨
     [사진 주소 오른쪽 | 설명]   왼쪽 · 오른쪽 · 전체 · 가운데
     [영상 주소 | 설명]
     [2단] … [끝]           [3단] … [끝]
     [머리글] … [끝]        [박스] … [끝]
     [사진왼쪽] … [끝]      [사진오른쪽] … [끝]

     · 표시는 반드시 그 줄에 혼자 있어야 합니다.
     · 표시를 하나도 쓰지 않으면 평범한 문단 글이 됩니다.

     ※ 정규식의 여는 대괄호는 [[] , 닫는 대괄호는 맨 ] 로 적었습니다.
       백슬래시를 쓰지 않아 어떤 경로로 복사해도 깨지지 않습니다.
     ========================================================= */
  const LAY_POS = { '왼쪽':'left', '오른쪽':'right', '전체':'full', '가운데':'center' };

  /* 버튼 글자(2단·3단·박스)와 예전 표기(두단·세단·상자)를 모두 받습니다 */
  const LAY_BOX = {
    '두단':'hw-cols cols2', '2단':'hw-cols cols2', '이단':'hw-cols cols2',
    '세단':'hw-cols cols3', '3단':'hw-cols cols3', '삼단':'hw-cols cols3',
    '강조':'hw-lead',  '머리글':'hw-lead',  '리드':'hw-lead',
    '상자':'hw-boxed', '박스':'hw-boxed'
  };

  const BOX_WORDS  = '두단|2단|이단|세단|3단|삼단|강조|머리글|리드|상자|박스';
  const END_WORDS  = '끝|END|end';
  const SIDE_WORDS = '사진왼쪽|사진오른쪽|영상왼쪽|영상오른쪽|좌우|우좌|나란히';

  const RE_BOX  = new RegExp('^[[]\\s*(' + BOX_WORDS + ')\\s*]$');
  const RE_END  = new RegExp('^[[]\\s*(' + END_WORDS + ')\\s*]$');
  const RE_SIDE = new RegExp('^[[]\\s*(' + SIDE_WORDS + ')(?:\\s+(좁게|넓게))?\\s*]$');
  const RE_FIG  = new RegExp(
    '^[[](사진|이미지|영상)\\s+(\\S+)' +
    '(?:\\s+(왼쪽|오른쪽|전체|가운데))?\\s*' +
    '(?:[|]\\s*([^\\n]*?))?]$');

  /* 요약(평문)용 — 표시 줄은 통째로 걷어냅니다 */
  const RE_PLAIN_FIG = new RegExp('[[](사진|이미지|영상)[^\\n]*?]', 'g');
  const RE_PLAIN_TAG = /^[ \t]*[[][^\n]*?][ \t]*$/gm;

  /* ---------------------------------------------------------
     좌우 칸에 필요한 스타일 — 한 번만 심습니다
     --------------------------------------------------------- */
  function layStyle(){
    if (!document.head || document.getElementById('hw-lay-style')) return;
    const st = document.createElement('style');
    st.id = 'hw-lay-style';
    st.textContent = `
      .hw-side{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);
        gap:clamp(18px,2.4vw,40px);align-items:start;clear:both;
        margin:clamp(22px,2.6vw,38px) 0}
      .hw-side.narrow{grid-template-columns:minmax(0,.58fr) minmax(0,1fr)}
      .hw-side.wide{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}
      .hw-side.rev.narrow{grid-template-columns:minmax(0,1fr) minmax(0,.58fr)}
      .hw-side.rev.wide{grid-template-columns:minmax(0,1fr) minmax(0,1.6fr)}
      .hw-side-media,.hw-side-text{min-width:0}
      .hw-side-media{display:flex;flex-direction:column;gap:clamp(12px,1.4vw,20px)}
      .hw-side.rev .hw-side-media{order:2}
      .hw-side.rev .hw-side-text{order:1}
      .hw-side-media .hw-fig{float:none !important;width:100% !important;
        margin:0 !important;clear:none !important}
      .hw-side-media .hw-fig img,
      .hw-side-media .hw-fig video{width:100%;display:block}
      .hw-side-text > *:first-child{margin-top:0 !important}
      .hw-side-text > *:last-child{margin-bottom:0 !important}
      .hw-side + .hw-side{margin-top:clamp(14px,1.6vw,24px)}
      @media(max-width:768px){
        .hw-side,.hw-side.narrow,.hw-side.wide,
        .hw-side.rev.narrow,.hw-side.rev.wide{grid-template-columns:1fr !important}
        .hw-side.rev .hw-side-media{order:1}
        .hw-side.rev .hw-side-text{order:2}
      }`;
    document.head.appendChild(st);
  }

  /* 문단 안쪽 꾸밈 */
  function layInline(t){
    return esc(t).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  }

  /* 사진 · 영상 한 덩이 */
  function layFigure(kind, url, pos, cap){
    const p   = LAY_POS[pos || ''] || 'full';
    const box = (kind === '영상')
      ? embed(url, '', '', cap || '영상')
      : (isVideo(url)
          ? `<video src="${escAttr(url)}" controls playsinline preload="metadata"></video>`
          : `<img src="${escAttr(url)}" alt="${escAttr(cap || '')}"
                  loading="lazy" data-hwfb>`);
    return `<figure class="hw-fig hw-fig-${p}">${box}` +
           (cap ? `<figcaption>${layInline(cap)}</figcaption>` : '') + `</figure>`;
  }

  /* 본문 사진이 깨지면 그 자리만 비웁니다
     (태그 안에 onerror 를 적지 않기 위해 한 번만 걸어 둡니다) */
  function bindFigFallback(){
    document.addEventListener('error', e => {
      const el = e.target;
      if (el && el.tagName === 'IMG' && el.hasAttribute('data-hwfb')) el.remove();
    }, true);
  }
  if (document.readyState === 'loading')
       document.addEventListener('DOMContentLoaded', bindFigFallback);
  else bindFigFallback();

  function layoutHtml(src, nested){
    layStyle();

    const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    let out = '', para = [], quote = [], box = null;

    const flushPara  = () => { if(para.length){
      out += `<p>${para.map(layInline).join('<br>')}</p>`; para = []; } };
    const flushQuote = () => { if(quote.length){
      out += `<blockquote>${quote.map(layInline).join('<br>')}</blockquote>`; quote = []; } };
    const flushAll   = () => { flushQuote(); flushPara(); };

    /* 안쪽 글을 한 단계만 더 해석합니다 (끝없이 겹치는 것을 막습니다) */
    const inner = arr => nested
      ? esc(arr.join('\n')).replace(/\n/g, '<br>')
      : layoutHtml(arr.join('\n'), true);

    /* [2단] [박스] 같은 덩어리 */
    const closeBlock = () => {
      const cls = LAY_BOX[box.type] || 'hw-boxed';
      out += `<div class="${cls}">${inner(box.lines)}</div>`;
      box = null;
    };

    /* [사진왼쪽] 같은 좌우 칸 */
    const closeSide = () => {
      const rev  = /오른쪽|우좌/.test(box.type);
      const size = box.size === '좁게' ? ' narrow'
                 : box.size === '넓게' ? ' wide' : '';
      const figs = [], rest = [];

      box.lines.forEach(raw => {
        const f = raw.trim().match(RE_FIG);
        /* 칸 안에서는 왼쪽·오른쪽 지정을 무시하고 칸을 가득 채웁니다 */
        if(f) figs.push(layFigure(f[1], f[2], null, (f[4] || '').trim()));
        else  rest.push(raw);
      });

      const text = inner(rest);

      /* 사진을 한 장도 안 넣었으면 그냥 한 칸 글로 둡니다 */
      out += figs.length
        ? `<div class="hw-side${rev ? ' rev' : ''}${size}">` +
          `<div class="hw-side-media">${figs.join('')}</div>` +
          `<div class="hw-side-text">${text}</div></div>`
        : text;
      box = null;
    };

    const closeBox = () => { box.kind === 'side' ? closeSide() : closeBlock(); };

    for(const raw of lines){
      const l = raw.trim();

      /* 덩어리 안에 있는 동안은 [끝] 만 봅니다 */
      if(box){
        if(RE_END.test(l)) closeBox();
        else box.lines.push(raw);
        continue;
      }

      const side = l.match(RE_SIDE);
      if(side){
        flushAll();
        box = { kind:'side', type:side[1], size:side[2] || '', lines:[] };
        continue;
      }

      const open = l.match(RE_BOX);
      if(open){ flushAll(); box = { kind:'block', type:open[1], lines:[] }; continue; }

      /* 짝 없는 [끝] 은 글자로 남기지 않고 버립니다 */
      if(RE_END.test(l)) continue;

      if(!l){ flushAll(); continue; }

      if(/^(-{3,}|_{3,})$/.test(l)){ flushAll(); out += '<hr>'; continue; }

      const h = l.match(/^(#{2,3})\s+(.+)$/);
      if(h){
        flushAll();
        out += h[1].length === 2
          ? `<h3 class="hw-h3">${layInline(h[2])}</h3>`
          : `<h4 class="hw-h4">${layInline(h[2])}</h4>`;
        continue;
      }

      if(l[0] === '>'){ flushPara(); quote.push(l.slice(1).trim()); continue; }

      const f = l.match(RE_FIG);
      if(f){ flushAll(); out += layFigure(f[1], f[2], f[3], (f[4] || '').trim()); continue; }

      flushQuote();
      para.push(l);
    }

    if(box) closeBox();          /* [끝] 을 안 적었어도 알아서 닫습니다 */
    flushAll();
    return out;
  }

  /* 목록 요약용 — 표시 기호를 걷어낸 평문 */
  function layoutPlain(src){
    return String(src || '')
      .replace(/\r\n?/g, '\n')
      .replace(RE_PLAIN_FIG, ' ')
      .replace(RE_PLAIN_TAG, ' ')
      .replace(/^\s*#{2,3}\s*/gm, '')
      .replace(/^\s*>\s?/gm, '')
      .replace(/^\s*(-{3,}|_{3,})\s*$/gm, ' ')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  global.HW = global.HW || {};
  Object.assign(global.HW, {
    VER,
    qs, qsa, esc, escAttr, nl2br, isVideo, media, embed, isEmbeddable, ytId,
    ymd, korDate, hm,
    applyValues, initValues, drawer,
    toast, okMsg, errMsg, loading, empty, pickFile,
    layoutHtml, layoutPlain
  });
})(window);