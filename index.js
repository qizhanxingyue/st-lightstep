// Lightstep · phone-first, same-origin SillyTavern extension. No global network or timer patches.
const KEY = Symbol.for('qizhanxingyue.lightstep.v1');
const PREF = 'st-lightstep:device:1';
const DEFAULTS = { mode: 'daily', launch: true, lists: true, motion: true, paint: true };
const context = () => globalThis.SillyTavern?.getContext?.();
const now = () => performance.now();
const t0 = now();
const $ = id => document.getElementById(id);
const clean = data => {
    const result = { ...DEFAULTS };
    if (['off', 'daily', 'fast'].includes(data?.mode)) result.mode = data.mode;
    for (const key of ['launch','lists','motion','paint']) {
        if (typeof data?.[key] === 'boolean') result[key] = data[key];
    }
    return result;
};
function loadPrefs() {
    try { return clean(JSON.parse(localStorage.getItem(PREF))); } catch { return clean(); }
}

// Restrict preloads to local, installed entry files. No custom URLs, query strings or traversal.
function asset(name, path, kind) {
    if (typeof path !== 'string' || !path || path.length > 220) return null;
    if (!/^(?:third-party\/)?[\p{L}\p{N}_. -]+$/u.test(name)) return null;
    const parts = (name + '/' + path).split('/');
    if (parts.some(x => !x || /^\.+$/.test(x) || !/^[\p{L}\p{N}_. -]+$/u.test(x))) return null;
    if (kind === 'css' ? !/\.css$/i.test(path) : !/\.m?js$/i.test(path)) return null;
    const u = new URL('/scripts/extensions/' + parts.map(encodeURIComponent).join('/'), location.origin);
    return u.origin === location.origin ? u.href : null;
}

function composeSchedule(ext, host, ctx, ownName) {
    const read = ext.getExtensionManifest || ctx?.getExtensionManifest;
    const names = ext.extensionNames;
    const disabled = ctx?.extensionSettings?.disabledExtensions;
    if (typeof read !== 'function' || !Array.isArray(names) || !Array.isArray(disabled)) return null;
    const active = new Set(names.filter(x => !disabled.includes(x)));
    const modules = new Set(ext.modules || []);
    const ver = String(host?.CLIENT_VERSION || '').split(':')[1] || '';
    function compatible(min) {
        if (!min) return true;
        const a = ver.match(/^(\d+)\.(\d+)\.(\d+)/), b = String(min).match(/^(\d+)\.(\d+)\.(\d+)/);
        if (!a || !b) return false;
        for (let i = 1; i <= 3; i++) if (+a[i] !== +b[i]) return +a[i] > +b[i];
        return true;
    }
    const queue = [];
    for (const name of active) {
        if (typeof name !== 'string') continue;
        let m;
        try { m = read(name); } catch { continue; }
        if (!m || !compatible(m.minimum_client_version) ||
            (m.requires != null && (!Array.isArray(m.requires) || !m.requires.every(k => modules.has(k)))) ||
            (m.dependencies != null && (!Array.isArray(m.dependencies) || !m.dependencies.every(k => active.has(k))))) continue;
        const urls = [asset(name,m.js,'js'),asset(name,m.css,'css')].filter(Boolean);
        if (urls.length) queue.push({ name, urls, order: parseInt(m.loading_order,10), title: String(m.display_name || name) });
    }
    queue.sort((a,b) => a.order - b.order || a.title.localeCompare(b.title));
    const i = queue.findIndex(x => x.name === ownName);
    return i < 0 ? null : queue.slice(i+1);
}

// Browser hints only: the host keeps exclusive control of extension execution and CSS insertion.
function warmStartup(ext, host, state, ownName, onCleanup) {
    const net = navigator.connection;
    const hints = document.createElement('link').relList;
    if (net?.saveData || ['slow-2g','2g'].includes(net?.effectiveType)) { state.launchNote = '省流量模式，已跳过'; return; }
    const modules = !!hints?.supports?.('modulepreload');
    const styles = !!hints?.supports?.('preload');
    if (!modules && !styles) { state.launchNote = '浏览器未提供预载'; return; }
    const list = composeSchedule(ext, host, context(), ownName);
    if (!list) { state.launchNote = '当前酒馆没有兼容的清单接口'; return; }
    const windowSize = net?.effectiveType === '3g' ? 2 : 4;
    const known = new Set(), issued = new Set(), slots = new Map(), links = [];
    let cursor = 0, finished = false, endTimer = 0;
    const realUrl = node => node?.tagName === 'SCRIPT' ? node.src :
        (node?.tagName === 'LINK' && node.rel === 'stylesheet' ? node.href : '');
    for (const node of document.querySelectorAll('script[src],link[rel="stylesheet"]')) known.add(realUrl(node));
    function fill() {
        const excluded = context()?.extensionSettings?.disabledExtensions;
        if (!Array.isArray(excluded)) return;
        while (!finished && slots.size < windowSize && cursor < list.length) {
            const item = list[cursor++];
            if (excluded.includes(item.name) || item.urls.some(x => known.has(x))) continue;
            for (const href of item.urls) {
                const css = href.endsWith('.css');
                if (issued.has(href) || (css ? !styles : !modules)) continue;
                const hint = document.createElement('link');
                hint.rel = css ? 'preload' : 'modulepreload';
                if (css) hint.as='style';
                hint.href=href;
                hint.dataset.lightstep='preload';
                hint.addEventListener('load',()=>{state.loaded++;},{once:true});
                hint.addEventListener('error',()=>{state.failed++;},{once:true});
                links.push(hint);
                issued.add(href);
                state.hints++;
                slots.set(item.name,item);
                document.head.append(hint);
            }
        }
    }
    const observer = new MutationObserver(records => {
        let changed = false;
        for (const record of records) for (const node of record.addedNodes) {
            const url = realUrl(node);
            if (!url) continue;
            known.add(url);
            for (const [name, item] of slots) {
                if (item.urls.includes(url)) { slots.delete(name); changed=true; }
            }
        }
        if (changed) fill();
    });
    observer.observe(document.head,{childList:true});
    observer.observe(document.body,{childList:true});
    const stop = () => {
        if(finished) return;
        finished=true;
        observer.disconnect();
        clearTimeout(endTimer);
        for (const el of links) el.remove();
        slots.clear();
    };
    endTimer=setTimeout(stop,45000);
    onCleanup(stop);
    fill();
    state.launchNote = list.length ? '启动预载已运行' : '没有待加载的扩展';
}

// Scope containment to repeated list items. Leave the chat DOM, editors, and content of cards alone.
const CSS_TEXT = `
#lightstep-entry{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:42px;margin:5px 0;width:100%;font:inherit;text-align:left;cursor:pointer;box-sizing:border-box}
#lightstep-entry small{font-size:.78em;opacity:.8}
@supports (content-visibility:auto) and (contain-intrinsic-block-size:auto 70px) {
  html[data-ls-lists] :is(#rm_print_characters_block .character_select,#rm_print_characters_block .group_select,.stm-wi-entry-card,.stm-prompt-card):nth-child(n+10):not(.is-expanded,.is-dragging,.ui-sortable-helper,:focus-within,:hover,:active) {
    content-visibility:auto;
    contain-intrinsic-block-size:auto 66px;
  }
  html[data-ls-lists] .jd-bookshelf .jd-story-grid>.jd-story-card:nth-child(n+13):not(:focus-within,:hover,:active) {
    content-visibility:auto;
    contain-intrinsic-block-size:auto var(--ls-cover-height,205px);
  }
}
html[data-ls-motion] :is(#top-settings-holder .drawer-toggle,#chat .mes_buttons,#send_form .menu_button,#extensionsMenu .list-group-item,.jd-bookshelf .jd-open-card,.stm-prompt-card,.stm-wi-entry-card) {
    touch-action:manipulation;
    transition-duration:45ms!important;
    transition-delay:0ms!important;
}
html[data-ls-paint] body :is(#chat,#send_form,#top-bar,.drawer-content,.stm-dialog,.stm-char-world-dock,.stm-reader-dock,.jd-shelf-dialog,.stm-preset-dock,.stm-float-popover,#extensionsMenu,#options) {
    -webkit-backdrop-filter:none!important;
    backdrop-filter:none!important;
}
html[data-ls-paint] :is(.stm-wi-entry-card,.stm-prompt-card,.jd-story-card,#rm_print_characters_block .avatar,#chat .mes .avatar img,#chat .mes_block) {
    box-shadow:none!important;
}
html[data-ls-paint="fast"] #chat .mes :is(.mes_text,.mes_text p,.mes_text i,.mes_text q,.ch_name,.mes_buttons,.mes_reasoning),
html[data-ls-paint="fast"] :is(#send_textarea,#top-settings-holder .drawer-icon,.stm-topbar,.jd-bookshelf .jd-title) {
    text-shadow:none!important;
}
html[data-ls-paint="fast"] :is(#top-bar,#bg1,#bg_custom,.jd-cover,.jd-cover img,.mes .avatar img),
html[data-ls-paint="fast"] #chat .mes::before,html[data-ls-paint="fast"] #chat .mes::after {
    animation-play-state:paused!important;
}
html[data-ls-paint="fast"] :is(.jd-story-card,.jd-cover img,.stm-wi-entry-card,.stm-prompt-card,#rm_print_characters_block .avatar img,#chat .mes .avatar img) {
    transition-duration:1ms!important;
    transition-delay:0ms!important;
}
`;


// Keep only aggregate script times. Do not store URLs, arguments or stack traces.
function observeSlowFrames(data,cleanup) {
    if (!globalThis.PerformanceObserver?.supportedEntryTypes?.includes('long-animation-frame')) return;
    try {
        const observer = new PerformanceObserver(records=>{
            if (document.hidden) return;
            for(const event of records.getEntries()){
                if(event.startTime < data.since || event.duration < 50)continue;
                const frame = new Map();
                for (const s of event.scripts || []) {
                    if(!s.sourceURL || s.duration<8)continue;
                    let url;
                    try {url=new URL(s.sourceURL);}catch{continue;}
                    if(url.origin!==location.origin)continue;
                    const match=url.pathname.match(/^\/scripts\/extensions\/(third-party\/)?([^/]{1,140})\//);
                    let label;
                    if(match) {
                        try { label=decodeURIComponent(match[2]); } catch { continue; }
                        label=label.replace(/[^\p{L}\p{N}._ -]/gu,'').slice(0,44);
                        if(!label)continue;
                        if(!match[1])label='内置 · '+label;
                    } else if(url.pathname==='/script.js'||url.pathname.startsWith('/scripts/'))label='酒馆主体';
                    else continue;
                    frame.set(label,(frame.get(label)||0)+s.duration);
                }
                for(const [label, ms] of frame){
                    if(!data.costs.has(label)&&data.costs.size>=80)continue;
                    const entry=data.costs.get(label)||{label,total:0,frames:0};
                    entry.total+=ms;entry.frames++;data.costs.set(label,entry);
                }
            }
        });
        observer.observe({type:'long-animation-frame'});
        data.canTrace=true;
        cleanup.push(()=>observer.disconnect());
    } catch { /* Older WebViews still have the short rAF samples. */ }
}

function makeRuntime() {
    let prefs = loadPrefs(), alive = false, ready = false, epoch = 0, style, button, host, cancelPreload;
    let installedDuration, savedDuration, cachedPanel, panelLoad, native = false;
    const cleanup = [];
    const data = { start:t0, ready:null, hints:0, loaded:0, failed:0, launchNote:'尚未启用', maxGap:0, frames:0, stalls:0,
        since:0, costs:new Map(), canTrace:false, volatile:false, renderSupported:!!globalThis.CSS?.supports?.('content-visibility','auto') && CSS.supports('contain-intrinsic-block-size','auto 66px') };
    const active = () => alive && prefs.mode !== 'off';
    function listen(el,type,fn,options) {
        el.addEventListener(type,fn,options);
        cleanup.push(()=>el.removeEventListener(type,fn,options));
    }
    function applyDuration(){
        const reduce = context()?.powerUserSettings?.reduced_motion || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if(reduce) document.documentElement.removeAttribute('data-ls-motion');
        else if(active() && prefs.motion)document.documentElement.setAttribute('data-ls-motion',prefs.mode);
        if (!host?.setAnimationDuration || !Number.isFinite(host.animation_duration)) return;
        if (installedDuration !== undefined && host.animation_duration !== installedDuration) {
            // The user or another plugin took over. Never restore our stale value.
            installedDuration=savedDuration=undefined;
        }
        const original=savedDuration ?? host.animation_duration;
        const duration = active() && prefs.motion && !reduce ? Math.min(original,prefs.mode==='fast'?18:55) : original;
        if (duration !== host.animation_duration) {
            if (savedDuration === undefined) savedDuration=host.animation_duration;
            host.setAnimationDuration(duration);
            installedDuration=duration;
        }
        if (duration===original) installedDuration=savedDuration=undefined;
    }
    function apply() {
        const el = document.documentElement;
        for(const key of ['lists','motion','paint']) {
            const attr = 'data-ls-'+key;
            if(active() && prefs[key]) el.setAttribute(attr,prefs.mode);
            else el.removeAttribute(attr);
        }
        applyDuration();
        if (!active() || !prefs.launch) cancelPreload?.();
        if (!active()) cachedPanel?.pause?.();
        if (button) button.lastElementChild.textContent = ({off:'已暂停',daily:'日常',fast:'轻快'})[prefs.mode] + '  ›';
    }
    function change(patch){
        prefs=clean({...prefs,...patch});
        try {localStorage.setItem(PREF,JSON.stringify(prefs));data.volatile=false;} catch {data.volatile=true;}
        apply();
    }
    // Sample frames only after interaction, never in a permanent rendering loop.
    let raf=0, last=0, until=0;
    function frame(t){
        raf=0;
        if (!alive || document.hidden || cachedPanel?.visible()) {last=0;return;}
        if(last && t>last) {
            const gap=t-last;
            data.frames++; data.maxGap=Math.max(data.maxGap,gap);
            if(gap>50) data.stalls++;
        }
        last=t;
        if(t<until) raf=requestAnimationFrame(frame); else last=0;
    }
    function sample() {
        if(!alive || document.hidden || cachedPanel?.visible())return;
        until=now()+420;
        if(!raf)raf=requestAnimationFrame(frame);
    }
    function reset() {data.frames=data.maxGap=data.stalls=0;data.costs.clear();data.since=now();}
    function stopFrame(){cancelAnimationFrame(raf);raf=last=until=0;}
    function complete(){
        if(!alive || ready)return;
        ready=true;
        data.ready=now();data.since=data.ready;
        observeSlowFrames(data,cleanup);
        cancelPreload?.();
        mount();
        applyDuration();
    }
    function open(){
        if(!alive)return;
        if(cachedPanel){cachedPanel.open();return;}
        if(panelLoad)return panelLoad;
        const version=epoch;
        panelLoad=import('./panel.js').then(mod=>{
            if(!alive || version!==epoch)return;
            cachedPanel=mod.createPanel({prefs:()=>prefs,data,change,reset,defaults:DEFAULTS,native});
            cachedPanel.open();
        }).catch(()=>globalThis.toastr?.warning?.('轻步面板未能加载，请检查网络后重试。'))
        .finally(()=>{if(version===epoch)panelLoad=null;});
        return panelLoad;
    }
    function mount(){
        const target=$('extensions_settings')||$('extensions_settings2');
        if(!target || button?.isConnected)return;
        button=document.createElement('button');
        button.type='button';button.id='lightstep-entry';button.className='menu_button';
        const title=document.createElement('span'),mode=document.createElement('small');
        title.textContent='轻步 · 流畅优化';
        button.append(title,mode); button.addEventListener('click',open);
        target.append(button);
        apply();
    }
    function enable(){
        if(alive)return;
        alive=true; const version=++epoch;
        const ctx=context();
        if(!ctx || !document.body){alive=false;return;}
        style=document.createElement('style');style.id='lightstep-paint';style.textContent=CSS_TEXT;
        document.head.append(style);
        apply();
        const src=ctx.eventSource, types=ctx.eventTypes||ctx.event_types||{};
        const bind=(name,fn)=>{
            if(!name||!src?.on)return;
            src.on(name,fn);
            cleanup.push(()=>{if(src.removeListener)src.removeListener(name,fn);else src.off?.(name,fn);});
        };
        const firstScript = [...document.scripts].find(s=>s.type==='module' && s.src && new URL(s.src).origin===location.origin && new URL(s.src).pathname==='/script.js');
        const myPath=new URL(import.meta.url).pathname;
        const owner=myPath.match(/^\/scripts\/extensions\/(third-party\/[^/]+)\/[^/]+\.js$/)?.[1];
        const isNative = /^https?:$/.test(location.protocol) && !!owner && !!firstScript && !window.__TAURI_INTERNALS__ && !window.__TAURITAVERN__;
        native=isNative;
        if(isNative) {
            // Import the same already running ESM instances. No entry code of other extensions is imported here.
            const ext = active() && prefs.launch && !ready ? import('/scripts/extensions.js') : Promise.resolve(null);
            Promise.all([ext,import(firstScript.src)]).then(([e,h])=>{
                if(!alive || version!==epoch)return;
                host=h;
                applyDuration();
                if(!ready && active() && e && prefs.launch)
                    warmStartup(e,h,data,decodeURIComponent(owner),stop=>{cancelPreload=stop;});
            }).catch(()=>{data.launchNote='宿主接口未就绪，沿用原生加载';});
        } else if(!isNative)data.launchNote='兼容模式，仅使用界面优化';
        if(ready)observeSlowFrames(data,cleanup);
        bind(types.APP_READY,complete);
        bind(types.APP_INITIALIZED,()=>{if(alive){cancelPreload?.();mount();applyDuration();}});
        bind(types.THEME_UPDATED,applyDuration);
        const motionPref = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        if(motionPref?.addEventListener)listen(motionPref,'change',applyDuration);
        const nativeMotion=$('reduced_motion');
        if(nativeMotion)listen(nativeMotion,'input',()=>queueMicrotask(()=>{if(alive)applyDuration()}));
        for(const e of ['pointerdown','scroll','input'])listen(document,e,sample,{passive:true,capture:true});
        listen(document,'visibilitychange',stopFrame);
        mount();
        const parser=ctx.SlashCommandParser;
        if(parser?.addCommandObject && ctx.SlashCommand?.fromProps && !parser.commands?.lightstep){
            try { parser.addCommandObject(ctx.SlashCommand.fromProps({
                name:'lightstep',helpString:'打开轻步流畅优化，调整菜单响应、绘制和启动预载。',
                callback:()=>{globalThis[KEY]?.open();return '';}
            })); } catch { /* Drawer remains available on legacy clients. */ }
        }
    }
    function disable(){
        if(!alive)return;
        alive=false;epoch++;
        cancelPreload?.();cancelPreload=null;
        for (const fn of cleanup.splice(0)) {try{fn();}catch{}}
        stopFrame();reset();apply();
        cachedPanel?.destroy();cachedPanel=panelLoad=null;
        style?.remove();button?.remove();button=null;
    }
    return {enable,disable,open};
}
globalThis[KEY]?.disable?.();
const runtime=makeRuntime();
globalThis[KEY]=runtime;
export function onEnable(){ if(globalThis[KEY]===runtime)runtime.enable(); }
export function onDisable(){runtime.disable();}
onEnable();

