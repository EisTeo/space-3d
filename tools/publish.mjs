// 완성본을 이 사이트에 넣는다:  node tools/publish.mjs kepler=../kepler-lab/케플러궤도.html sun=...
// 파일마다 '새 판 확인' 조각을 붙이고, 내용에서 판 이름을 만들어 versions.json 과 첫 화면의 주소에 적는다.
// 인자가 없으면 첫 화면(index)의 판만 다시 적는다. index.html 은 이 폴더의 것을 그대로 고쳐 쓴다.
import fs from 'fs'; import path from 'path'; import { createHash } from 'crypto'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), MARK = /<script data-fresh>[\s\S]*?<\/script>\n?/g;
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 8), list = fs.existsSync(at('versions.json')) ? JSON.parse(fs.readFileSync(at('versions.json'), 'utf8')) : {};
const run = (key, ver) => { // 브라우저에서 도는 조각. 아직 아무것도 누르지 않았으면 바로 새 판을 열고, 쓰는 중이면 단추로 알린다
  if (!/^http/.test(location.protocol)) return; let used = 0, last = 0, bar = null;
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { used = 1; }, { capture: true, once: true });
  const look = async () => { if (document.hidden || bar || Date.now() - last < 60000) return; last = Date.now(); let v; try { v = (await (await fetch('versions.json?' + last, { cache: 'no-store' })).json())[key]; } catch { return; }
    if (!v || v === ver || new URLSearchParams(location.search).get('v') === v) return; const go = () => location.replace(location.pathname + '?v=' + v + location.hash); if (!used) return go();
    bar = document.createElement('div'); bar.setAttribute('role', 'status'); bar.style.cssText = 'position:fixed;z-index:99;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;align-items:center;gap:6px;padding:5px 6px 5px 18px;border-radius:26px;background:#f3efe6;color:#10131c;font:600 15px/1.4 Pretendard,P,"Malgun Gothic",sans-serif;white-space:nowrap;box-shadow:0 6px 24px rgba(0,0,0,.45)';
    const b = (t, css, fn) => { const e = document.createElement('button'); e.type = 'button'; e.textContent = t; e.style.cssText = 'min-height:44px;min-width:44px;border:0;border-radius:22px;padding:0 16px;font:inherit;cursor:pointer;' + css; e.onclick = fn; return e; };
    bar.append('고친 판이 있습니다', b('새로 열기', 'background:#10131c;color:#f3efe6;margin-left:8px', go), b('나중에', 'background:none;color:#10131c;padding:0 12px', () => { bar.hidden = true; bar.style.display = 'none'; })); document.body.append(bar); };
  look(); for (const [t, k] of [[window, 'pageshow'], [document, 'visibilitychange']]) t.addEventListener(k, look);
};
const put = (key, html) => { const clean = html.replace(MARK, ''), ver = hash(clean + run), i = clean.lastIndexOf('</body>'); if (i < 0) throw Error(key + ': </body> 없음'); list[key] = ver; fs.writeFileSync(at(key + '.html'), clean.slice(0, i) + `<script data-fresh>(${run})(${JSON.stringify(key)},${JSON.stringify(ver)})</script>\n` + clean.slice(i)); };
for (const a of process.argv.slice(2)) { const [k, f] = [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)]; if (!fs.existsSync(at(k + '.html'))) throw Error('없는 이름: ' + k); put(k, fs.readFileSync(f, 'utf8')); }
put('index', fs.readFileSync(at('index.html'), 'utf8').replace(/href="([a-z]+)\.html(\?v=[^"]*)?"/g, (m, k) => list[k] ? `href="${k}.html?v=${list[k]}"` : m));
fs.writeFileSync(at('versions.json'), JSON.stringify(list, null, 1) + '\n'); console.log(list);
