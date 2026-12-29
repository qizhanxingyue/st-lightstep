// Lightstep · phone-first, same-origin SillyTavern extension. No global network or timer patches.
const KEY = Symbol.for('qizhanxingyue.lightstep.v1');
const PREF = 'st-lightstep:device:1';
const DEFAULTS = { mode: 'daily', launch: true, strategy:'auto', learn:true, progress:true, lists: true, motion: true, paint: true, ime: true, avatars: true, past: true };
const context = () => globalThis.SillyTavern?.getContext?.();
const now = () => performance.now();
const t0 = now();
const $ = id => document.getElementById(id);
const clean = data => {
    const result = { ...DEFAULTS };
    if (['off', 'daily', 'fast'].includes(data?.mode)) result.mode = data.mode;
    if(['auto','many','gentle'].includes(data?.strategy))result.strategy=data.strategy;
    for (const key of ['launch','learn','progress','lists','motion','paint','ime','avatars','past']) {
        if (typeof data?.[key] === 'boolean') result[key] = data[key];
    }
    return result;
};
function loadPrefs() {
    try { return clean(JSON.parse(localStorage.getItem(PREF))); } catch { return clean(); }
}

// Startup planner. The extension list is read from the active host; a remembered
// module is eligible only within the exact same installed version and folder.
const PLAN_KEY = 'st-lightstep:modules:2';
const ROOT = '/scripts/extensions/';
const cleanQuery = /^(?:(?:v|ver|version|rev|hash|t|build|cache)=[a-zA-Z0-9_.+-]{1,48}|_bbk_v=[0-9a-f]{1,14}-[0-9a-f]{1,18})$/i;
function asset(name, path, kind) {
    if (typeof path !== 'string' || !path || path.length > 220 || typeof name !== 'string') return null;
    if (!/^(?:third-party\/)?[\p{L}\p{N}_. -]+$/u.test(name)) return null;
    path=path.replace(/^\.\//,'');
    const [file,query,...rest]=path.split('?');
    const queryParts=query===undefined?[]:query.split('&');
    if(rest.length||queryParts.length>2||queryParts.some(p=>!cleanQuery.test(p)))return null;
    if(queryParts.length===2 && !queryParts.some(p=>p.startsWith('_bbk_v=')))return null;
    const parts=(name+'/'+file).split('/');
    if (parts.some(x=>!x || /^\.+$/.test(x) || !/^[\p{L}\p{N}_.@ +~-]+$/u.test(x)))return null;
    const suffix=kind==='css'?/\.css$/i:kind==='lang'?/\.json$/i:kind==='template'?/\.html$/i:/\.m?js$/i;
    if(!suffix.test(file))return null;
    const u=new URL(ROOT+name+'/'+path,location.origin);
    return u.origin===location.origin ? u.href:null;
}
function readPlan() {
    try {
        const raw=localStorage.getItem(PLAN_KEY);
        if(!raw || raw.length>32768)return new Map();
        const rows=JSON.parse(raw);
        if(!Array.isArray(rows)||rows.length>64)return new Map();
        return new Map(rows.filter(row=>Array.isArray(row)&&typeof row[0]==='string' && Array.isArray(row[1])).map(r=>[r[0],{paths:r[1],age:r[2]}]));
    } catch {return new Map();}
}
function dropPlan(){try{localStorage.removeItem(PLAN_KEY);}catch{}}
async function composeSchedule(ext, host, ctx, ownName) {
    const read=ext.getExtensionManifest || ctx?.getExtensionManifest;
    const names=ext.extensionNames;
    const disabled=ctx?.extensionSettings?.disabledExtensions;
    if(typeof read!=='function'||!Array.isArray(names)||!Array.isArray(disabled))return null;
    const off=new Set(disabled), active=new Set(names.filter(n=>!off.has(n)));
    const modules=new Set(ext.modules||[]);
    const ver=String(host?.CLIENT_VERSION||'').split(':')[1]||'';
    const locale=ctx?.getCurrentLocale?.()||'';
    function compatible(min){
        if(!min)return true;
        const a=ver.match(/^(\d+)\.(\d+)\.(\d+)/),b=String(min).match(/^(\d+)\.(\d+)\.(\d+)/);
        if(!a||!b)return false;
        for(let i=1;i<=3;i++)if(+a[i]!==+b[i])return +a[i]>+b[i];
        return true;
    }
    const queue=[];
    let sliceStart=now(), scanned=0;
    for(const name of active) {
        // Large installations can spend a long time in the host's per-name manifest lookup.
        // Return control to the browser in bounded slices while the host starts its next extension.
        if(++scanned%8===0 && now()-sliceStart>9){
            if(typeof globalThis.scheduler?.yield==='function')await globalThis.scheduler.yield();
            else await new Promise(resolve=>setTimeout(resolve,0));
            sliceStart=now();
        }
        if (typeof name!=='string')continue;
        let m;
        try {m=read(name);} catch {continue;}
        if (!m || !compatible(m.minimum_client_version) ||
            (m.requires!=null && (!Array.isArray(m.requires)||!m.requires.every(k=>modules.has(k)))) ||
            (m.dependencies!=null && (!Array.isArray(m.dependencies)||!m.dependencies.every(k=>active.has(k)))))continue;
        const js=asset(name,m.js,'js'), css=asset(name,m.css,'css');
        const lang=locale && m.i18n && Object.hasOwn(m.i18n,locale)?asset(name,m.i18n[locale],'lang'):null;
        if(!js&&!css)continue;
        const id=js&&/^[\w.+-]{1,55}$/.test(m.version||'')?
            JSON.stringify([name,m.version,m.js,ver,locale]):'';
        queue.push({name,id,js,css,lang,order:parseInt(m.loading_order,10),title:String(m.display_name||name).slice(0,75)});
    }
    queue.sort((a,b)=>a.order-b.order || a.title.localeCompare(b.title));
    const me=queue.findIndex(item=>item.name===ownName);
    return me<0?null:queue.slice(me+1);
}

// Only static module and template paths observed in an entry's load window. Avoid importing code, reading
// response bodies, or recording query strings other than plain asset revisions.
function safeChild(item,relative){
    if(typeof relative!=='string'||relative.length>160||!relative)return null;
    if(/^(?:(?:html|templates|views|src|dist)\/[\w./@~-]+|(?:settings|template|panel|drawer))\.html(?:\?|$)/i.test(relative))
        return asset(item.name,relative,'template');
    if(!/^(?:(?:src|lib|libs|modules|chunks|dist|build|vendor|assets|scripts|js|static|core)\/[\w./@~-]*|[\w.@~-]+)\.m?js(?:\?|$)/i.test(relative))return null;
    const url=asset(item.name,relative,'js');
    return url && url!==item.js ? url:null;
}
function learnPlan(list,resources,readyHints,boot){
    const byName=new Map(), plan=[];
    let count=0;
    for (const item of list) {
        if(!item.id || !item.jsEnd || !item.start || item.jsError)continue;
        item.learned=new Set();
        byName.set(item.name,item);
    }
    for(const entry of resources){
        const template=/\.html(?:\?|$)/i.test(entry.name);
        if(template?!['fetch','xmlhttprequest'].includes(entry.initiatorType):entry.initiatorType!=='script')continue;
        if(entry.duration<3||entry.responseStatus>=400 ||
           entry.decodedBodySize>600000 || !entry.name.startsWith(location.origin+ROOT))continue;
        const rel=entry.name.slice((location.origin+ROOT).length);
        const hit=rel.match(/^((?:third-party\/)?[^/]+)\/(.+)$/);
        if(!hit)continue;
        let item;
        try{item=byName.get(decodeURIComponent(hit[1]));}catch{continue;}
        if(!item||item.learned.size>=4 || entry.startTime+3<item.start)continue;
        // The host may await an activation hook after the module's load event.
        const end = template ? Math.min(item.nextStart || boot.end, item.jsEnd+3800) : item.jsEnd;
        if(entry.responseEnd>end+5)continue;
        if(safeChild(item,hit[2])===entry.name)item.learned.add(hit[2]);
    }
    for (const item of byName.values()){
        // Retire unconfirmed paths periodically rather than requesting stale files forever.
        const age=(item.age||0)+1;
        if(age<5)for(const path of item.prior||[]){
            if(item.learned.size>=4)break;
            if(readyHints.has(safeChild(item,path)))item.learned.add(path);
        }
        if(!item.learned.size)continue;
        const files=Array.from(item.learned).slice(0,48-count);
        plan.push([item.id,files,age>=5?0:age]);count+=files.length;
        if(count>=48)break;
    }
    try {
        const text=JSON.stringify(plan);
        if(text.length<=32768){
            if(count)localStorage.setItem(PLAN_KEY,text);else dropPlan();
            boot.saved=count;
        }
    } catch {boot.saved=-1;}
}

// Passive, page-local startup measurements. Only coarse categories, numbers
// and the display labels of extension entries survive the resource callback.
const startupPaths = new Map([
    ['/api/plugins/baibaoku/v1/extensions/manifest-bundle','柏宝库 · 合并清单'],
    ['/api/plugins/baibaoku/v1/settings/fast-get','柏宝库 · 设置'],
    ['/api/plugins/baibaoku/v1/fast-version','柏宝库 · 版本'],
    ['/api/plugins/baibaoku/v1/characters/fast-list','柏宝库 · 角色列表'],
    ['/api/plugins/baibaoku/v1/chats/recent','柏宝库 · 最近聊天'],
    ['/api/settings/get','酒馆设置'], ['/api/characters/all','角色列表'],
    ['/api/avatars/get','用户头像'], ['/api/backgrounds/all','背景列表'],
    ['/api/groups/all','群组列表'], ['/api/chats/recent','最近聊天'],
    ['/api/chats/get','聊天载入'], ['/api/chats/group/get','群聊载入'],
    ['/api/extensions/discover','扩展发现'], ['/api/extensions/version','扩展版本检查'],
    ['/api/extensions/update','扩展更新'], ['/api/plugins/baibaoku/v1/early/bridge.js','柏宝库 · 启动脚本']
]);
function trackBoot(state, progress) {
    const b=state.boot;
    const groups=new Map();
    let observer, lastUpdate=t0, lastSignal='', ticker, surface, retired=false;
    let lastGroup='', signalTime=0, stamp=0;
    b.bundled=!!globalThis.__baibaokuStaticAssets?.enabled;
    b.blocks=[];
    function digest(rows){
        for(const r of rows) {
            if(!r.name || r.duration<0 || r.entryType!=='resource')continue;
            const same=r.name.startsWith(location.origin+'/');
            const path=same?r.name.slice(location.origin.length).split(/[?#]/,1)[0]:'';
            let label=startupPaths.get(path);
            if(!label && path.startsWith(ROOT)&&path.endsWith('/manifest.json'))label='独立扩展清单';
            if(!label && path.startsWith(ROOT)&&/\.(?:m?js|css|html|json)$/i.test(path))label='扩展静态资源';
            if(!label && path.startsWith('/api/plugins/baibaoku/'))label='柏宝库 · 其他资源';
            if(!label && path.startsWith('/scripts/')&&path.endsWith('.js'))label='酒馆核心脚本';
            if(!label && path.startsWith('/thumbnail'))label='缩略图';
            if(!label && !same && /^https?:\/\//.test(r.name)){
                const suffix=r.name.split(/[?#]/,1)[0];
                if(r.initiatorType==='css'||/\.(?:woff2?|ttf|otf)$/i.test(suffix))label='站外字体或样式资源';
                else if(/\.css$/i.test(suffix))label='站外样式';
                else if(r.initiatorType==='script')label='站外脚本';
            }
            if(!label)continue;
            const total=groups.get(label)||{label,count:0,max:0,errors:0};
            total.count++;
            total.max=Math.max(total.max,Math.round(r.duration));
            if(r.responseStatus>=400)total.errors++;
            groups.set(label,total);
            if(label==='柏宝库 · 合并清单'){b.bundleMs=r.duration;b.bundled=true;}
            if(r.responseEnd>=t0 && r.responseEnd>=signalTime && startupPaths.has(path)){
                lastGroup=label;
                signalTime=r.responseEnd;
            }
        }
    }
    try {
        // No global resource-buffer changes. Older browsers may expose only part of early startup.
        const initial=performance.getEntriesByType('resource');
        digest(initial);
        observer=new PerformanceObserver(list=>{if(!retired)digest(list.getEntries());});
        observer.observe({type:'resource'});
    } catch { /* Stage events still work without performance entries. */ }

    const loader=document.querySelector('#loader.splash-screen, #preloader .splash-screen') ||
        document.querySelector('#loader .splash-message')?.parentElement;
    function attach() {
        if(surface || !loader?.isConnected || !progress)return;
        const wrap=document.createElement('div');
        wrap.id='lightstep-start';
        wrap.setAttribute('aria-hidden','true');
        const shadow=wrap.attachShadow({mode:'open'});
        shadow.innerHTML=`<style>
        :host{display:block!important;flex:none!important;pointer-events:none!important;margin:0 auto!important;
        color:inherit!important;width:min(330px,84vw,100%)!important;font:14px/1.4 system-ui,sans-serif!important;
        text-align:left!important;box-sizing:border-box!important;min-height:0!important;letter-spacing:normal!important}
        header{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:12px;opacity:.87}
        b{font-variant-numeric:tabular-nums;font-weight:500;white-space:nowrap}
        .track{background:#899c9950;height:4px;border-radius:6px;margin:9px 0;overflow:hidden}
        i{background:#53bfae;height:100%;display:block;transform-origin:left;transform:scaleX(0)}
        p,small{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;margin:0}
        small{font-size:11.5px;opacity:.77;margin-top:4px}
        @media(max-height:460px){small{display:none}.track{margin:5px 0}:host{font-size:12px!important}}
        </style><header><span>轻步 · 启动观察</span><b></b></header><div class="track"><i></i></div><p></p><small></small>`;
        surface={wrap,elapsed:shadow.querySelector('b'),line:shadow.querySelector('p'),
            bar:shadow.querySelector('i'),sub:shadow.querySelector('small')};
        loader.append(wrap);
    }
    function removeSurface(){
        clearTimeout(ticker);
        surface?.wrap.remove();
        surface=null;
        document.documentElement.removeAttribute('data-ls-splash');
    }
    function update(){
        if(retired || !loader?.isConnected){removeSurface();return;}
        if(!document.hidden){
            const t=now();
            // Avoid flashing a secondary UI on fast starts.
            if(t-t0>=800)attach();
            if(surface){
                let label,sub;
                const elapsed=Math.floor((t-lastUpdate)/1000);
                const title=b.pendingTitle;
                const count=b.observed||0;
                const ratio=b.planned ? Math.min(1,count/b.planned) : 0;
                if(b.initialized!=null) label='正在完成酒馆初始化';
                else if(b.end!=null) label='扩展阶段结束 · 正在准备酒馆';
                else if(title) label='等待入口 · '+title;
                else if(b.lastTitle)label='最近完成 · '+b.lastTitle;
                else label='正在准备扩展与界面';
                if(navigator.onLine===false){
                    sub='浏览器报告网络已断开 · 等待连接恢复';
                }else if(elapsed>=7){
                    sub='此阶段已等待 '+elapsed+' 秒 · 可截图记录当前步骤';
                }else if(b.end!=null && lastGroup && signalTime>=b.end){
                    sub='最近响应 · '+lastGroup;
                }else if(b.end!=null)sub='正在等待酒馆就绪信号';
                else sub=b.planned?'扩展入口已响应 '+count+' / '+b.planned : '等待扩展清单或就绪信号';
                surface.elapsed.textContent=(t/1000).toFixed(1)+' s';
                if(surface.line.textContent!==label)surface.line.textContent=label;
                if(surface.sub.textContent!==sub)surface.sub.textContent=sub;
                surface.bar.style.transform='scaleX('+ratio+')';
            }
        }
        ticker=setTimeout(update,650);
    }
    b.touch=(key)=>{
        if(lastSignal!==key){lastSignal=key; lastUpdate=now();}
    };
    if(loader){
        document.documentElement.setAttribute('data-ls-splash','');
        if(progress)ticker=setTimeout(update,820);
    }
    function finish(){
        if(retired)return;
        retired=true;
        clearTimeout(stamp);
        removeSurface();
        if(observer){
            try{ digest(observer.takeRecords());observer.disconnect(); }catch{}
        }
        b.blocks=Array.from(groups.values()).sort((x,y)=>y.max-x.max);
        b.touch=null;
    }
    // A broken host may never emit APP_READY. An observer should not run for the entire tab lifetime.
    stamp=setTimeout(finish,180000);
    return {finish};
}

async function warmStartup(ext,host,state,ownName,opts,valid,onCleanup) {
    const b=state.boot;
    const ctx=context();
    const list=await composeSchedule(ext,host,ctx,ownName);
    if(!valid())return;
    if(!list){state.launchNote='酒馆未提供兼容的扩展清单，沿用原生加载';return;}
    b.planned=list.length;
    const conn=navigator.connection, reduced=conn?.saveData||['slow-2g','2g'].includes(conn?.effectiveType);
    // A high RTT can be classified as 3g on an otherwise fast link. Do not serialize
    // dozens of small extensions just because their server is far away.
    const limited = conn?.downlink>0 && conn.downlink<=1.1;
    const slow = conn?.effectiveType==='3g';
    const gentle=opts.strategy==='gentle'||limited||(navigator.deviceMemory>0&&navigator.deviceMemory<=2)
        || (slow && list.length<24 && opts.strategy!=='many');
    const many=!gentle && (opts.strategy==='many'||list.length>=24);
    let resources=performance.getEntriesByType?.('resource')||[];
    const manifestRows=resources.filter(r=>r.name.startsWith(location.origin+ROOT)&&r.name.endsWith('/manifest.json')&&r.startTime<t0);
    b.manifests=manifestRows.length;
    if(b.manifests){
        b.manifestMs=Math.max(...manifestRows.map(r=>r.responseEnd))-Math.min(...manifestRows.map(r=>r.startTime));
    }
    const proto=manifestRows[manifestRows.length-1]?.nextHopProtocol || performance.getEntriesByType?.('navigation')?.[0]?.nextHopProtocol;
    const multiplex=/^(h2|h3)/.test(proto||'');
    const ahead=gentle?3:many?(slow?10:multiplex?18:12):6;
    const budget=gentle?3:many?(slow?6:multiplex?12:6):5;
    const support=document.createElement('link').relList;
    const canModule=support?.supports?.('modulepreload');
    const canPreload=support?.supports?.('preload');
    const warm=opts.launch&&!reduced&&(canModule||canPreload);
    const remember=warm&&opts.learn&&canModule&&!gentle;
    const plan=remember?readPlan():new Map();
    const blocked=opts.launch?(reduced?'省流量模式，已跳过':'浏览器未提供预载'):'已关闭启动预载';
    state.launchNote=warm?(list.length?(gentle?'保守预载':many?'多插件预载':'常规预载'):'没有待加载的扩展'):blocked;
    b.limit=warm?budget:0;b.ahead=warm?ahead:0;
    const targets=new Map(),seen=new Set(),hints=new Set(),success=new Set(),links=[];
    const work=[];
    // A matching module/style that the server has already requested must not be requested twice.
    for(const el of document.querySelectorAll('link[rel="modulepreload"][href], link[rel="preload"][href]')){
        if(el.disabled || (el.media && !window.matchMedia?.(el.media)?.matches)) continue;
        if(el.rel==='modulepreload'||el.as==='style'||el.as==='fetch') hints.add(el.href);
    }
    let slots=0,front=0,cursor=0,closed=false,timeout,previous=null;
    let children=0, resourceObserver=null;
    list.forEach((item,i)=>{
        item.i=i;
        for(const url of [item.js,item.css])if(url)targets.set(url,item);
        if(!warm)return;
        if(item.lang&&canPreload)work.push({item,href:item.lang,kind:'lang'});
        if(item.js&&canModule)work.push({item,href:item.js,kind:'js'});
        if(item.css&&canPreload)work.push({item,href:item.css,kind:'css'});
        const saved=plan.get(item.id);
        if(saved && item.id && children<48) {
            item.prior=saved.paths.slice(0,4);
            item.age=Number.isInteger(saved.age)?saved.age:0;
            for(const relative of item.prior){
                const href=safeChild(item,relative);
                if(!href||children>=48)continue;
                const template=/\.html(?:\?|$)/i.test(relative);
                if(template && !canPreload)continue;
                // Do not replay a remembered submodule if the current import map assigns it a new revision.
                if(!template && href.includes('_bbk_v=') && typeof import.meta.resolve==='function'){
                    const plain=href.split('?')[0];
                    try {
                        const mapped=import.meta.resolve(plain);
                        if(mapped!==plain && mapped!==href)continue;
                    }catch{continue;}
                }
                work.push({item,href,kind:template?'template':'dep'});children++;
            }
        }
    });
    if(remember && globalThis.PerformanceObserver){
        try{
            resources=[];
            const collect=items=>{
                for(const entry of items)if(resources.length<750 && ['script','fetch','xmlhttprequest'].includes(entry.initiatorType) &&
                    entry.name.startsWith(location.origin+ROOT))resources.push(entry);
            };
            const po=new PerformanceObserver(records=>collect(records.getEntries()));
            po.observe({type:'resource'});
            resourceObserver={close(){collect(po.takeRecords());po.disconnect();}};
        }catch{resourceObserver=null;}
    }
    const hrefOf=el=>el?.tagName==='SCRIPT'?el.src:el?.tagName==='LINK'&&el.rel==='stylesheet'?el.href:'';
    function register(el){
        const url=hrefOf(el),item=targets.get(url);
        if(!item || seen.has(url))return false;
        seen.add(url);
        const time=now();
        if(item.start==null){
            if(previous && previous!==item)previous.nextStart=time;
            previous=item;
            item.start=time;
            b.pendingTitle=item.title;
            b.touch?.('entry:'+item.i);
        }
        front=Math.max(front,item.i+1);
        return true;
    }
    function finishEvent(event){
        const url=hrefOf(event.target),item=targets.get(url);
        if(!item)return;
        register(event.target);
        item.end=now();
        if(url===item.js){item.jsEnd=item.end;item.jsError=event.type==='error';}
        if(url===item.css)item.cssEnd=item.end;
        if(event.type==='error')b.entryErrors++;
        if(!item.finished && (!item.js||item.jsEnd) && (!item.css||item.cssEnd)){
            item.finished=true;b.observed++;
            b.pendingTitle='';
            b.lastTitle=item.title;
            b.touch?.('entry-end:'+item.i);
        }
    }
    function pump(){
        if(closed||!warm||document.hidden||state.failed>=4)return;
        const disabled=ctx.extensionSettings?.disabledExtensions;
        if(!Array.isArray(disabled))return;
        while(slots<budget && cursor<work.length){
            const {item,href,kind}=work[cursor];
            if(item.i>=front+ahead)break;
            cursor++;
            if(seen.has(href)||hints.has(href)||disabled.includes(item.name))continue;
            if((item.start && kind==='lang')||(item.jsEnd && (kind==='dep'||kind==='template')))continue;
            const tag=document.createElement('link');
            if(kind==='css'){tag.rel='preload';tag.as='style';}
            else if(kind==='lang'||kind==='template'){tag.rel='preload';tag.as='fetch';tag.crossOrigin='anonymous';}
            else tag.rel='modulepreload';
            if(item.i>=front+3)tag.fetchPriority='low';
            tag.dataset.lightstep='preload';
            tag.href=href;
            const release=event=>{
                tag.onload=tag.onerror=null;
                if(closed)return;
                slots--;
                if(event.type==='load'){state.loaded++;success.add(href);}
                else {
                    state.failed++;
                    if(kind==='dep'||kind==='template')dropPlan();
                }
                pump();
            };
            tag.onload=tag.onerror=release;
            state.hints++;slots++;
            if(kind==='dep'||kind==='template')b.childHints++;
            if(kind==='lang')b.langHints++;
            hints.add(href);links.push(tag);document.head.append(tag);
        }
    }
    const observer=new MutationObserver(records=>{
        let changed=false;
        for(const r of records)for(const el of r.addedNodes)if(register(el))changed=true;
        if(changed)pump();
    });
    const stop=reason=>{
        if(closed)return;
        closed=true;
        clearTimeout(timeout);observer.disconnect();
        document.removeEventListener('load',finishEvent,true);
        document.removeEventListener('error',finishEvent,true);
        document.removeEventListener('visibilitychange',pump);
        resourceObserver?.close();
        for(const link of links){link.onload=link.onerror=null;link.remove();}
        if(reason==='timeout')state.launchNote='预载观察超时，剩余扩展沿用原生加载';
        if(reason!=='done')return;
        b.end??=now();
        const tracked=list.filter(item=>item.start && item.end);
        b.gaps=tracked.map(item=>({title:item.title,time:Math.round((item.nextStart||b.end)-item.end)}))
            .filter(x=>x.time>=600).sort((x,y)=>y.time-x.time).slice(0,3);
        b.slowest=tracked.map(item=>({title:item.title,time:Math.round(item.end-item.start)}))
            .sort((a,b)=>b.time-a.time).slice(0,5);
        if(remember && !state.failed && tracked.length && opts.learn) {
            try{learnPlan(list,resourceObserver?resources:(performance.getEntriesByType?.('resource')||[]),success,b);}catch{}
        }
    };
    onCleanup(stop);
    document.addEventListener('load',finishEvent,true);
    document.addEventListener('error',finishEvent,true);
    document.addEventListener('visibilitychange',pump);
    for(const el of document.querySelectorAll('script[src],link[rel="stylesheet"]'))register(el);
    observer.observe(document.head,{childList:true});observer.observe(document.body,{childList:true});
    timeout=setTimeout(()=>stop('timeout'),90000);
    pump();
}


// Scope containment to repeated list items. Leave the chat DOM, editors, and content of cards alone.
const CSS_TEXT = `
html[data-ls-splash] #preloader{
    background-color:#14181e!important;
    -webkit-backdrop-filter:none!important;
    backdrop-filter:none!important;
}
html[data-ls-splash] #loader.splash-screen {
    gap:clamp(8px,3.6vh,32px)!important;
}
html[data-ls-splash] #loader.splash-screen,
html[data-ls-splash] #loader.splash-screen #load-spinner{
    transition-duration:0s!important;
    transition-delay:0s!important;
}
@media(max-height:520px){html[data-ls-splash] #loader.splash-screen .splash-logo{width:min(70px,15vh)!important}}
#lightstep-entry{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:42px;margin:5px 0;width:100%;font:inherit;text-align:left;cursor:pointer;box-sizing:border-box}
#lightstep-entry small{font-size:.78em;opacity:.8}
@supports (content-visibility:auto) and (contain-intrinsic-block-size:auto 70px) {
  html[data-ls-characters] #rm_print_characters_block :is(.character_select,.group_select):nth-child(n+10):not(.is-dragging,.ui-sortable-helper,:focus-within,:hover,:active),
  html[data-ls-lists] :is(.stm-wi-entry-card,.stm-prompt-card):nth-child(n+10):not(.is-expanded,.is-dragging,.ui-sortable-helper,:focus-within,:hover,:active) {
    content-visibility:auto;
    contain-intrinsic-block-size:auto var(--ls-row-h,66px);
  }
  html[data-ls-personas] #user_avatar_block>.avatar-container:nth-child(n+10):not(:focus-within,:hover,.selected,.ui-sortable-helper),
  html[data-ls-saves] :is(#select_chat_div>.select_chat_block_wrapper,.chatBackupsList>.chatBackupsListItem):nth-child(n+9):not(:focus-within,:hover,:active) {
    content-visibility:auto;
    contain-intrinsic-block-size:auto var(--ls-row-h,78px);
  }
  @supports selector(:has(*)) {
    html[data-ls-world] #world_popup_entries_list>.world_entry:nth-child(n+9):not(.is-open,.is-expanded,.bai-bai-wi-entry-expanded,.ui-sortable-helper,.ui-sortable-placeholder,:focus-within,:hover,:has(.inline-drawer-icon.up,.inline-drawer-content.openDrawer,.select2-container--open)) {
        content-visibility:auto;
        contain-intrinsic-block-size:auto var(--ls-row-h,54px);
    }
    body:not(.stm-turbo-active) #chat>.mes[data-ls-past]:not(.last_mes,.mes_editing,:focus-within,:has(iframe,video,canvas,audio,details[open],textarea,.mes_text input,.mes_text img,.mes_media_wrapper:not(:empty))) {
        content-visibility:auto;
        contain-intrinsic-block-size:auto var(--ls-history-h,64px);
    }
  }
  html[data-ls-lists] .jd-bookshelf .jd-story-grid>.jd-story-card:nth-child(n+13):not(:focus-within,:hover,:active) {
    content-visibility:auto;
    contain-intrinsic-block-size:auto var(--ls-row-h,205px);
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

// The host still owns all lists, filtering and chat data. Only presentation is changed here.
function busyOwner(key) {
    if (!globalThis.__baiBaiToolkitExtensionInstalled?.installed) return false;
    return context()?.extensionSettings?.baiBaiToolkit?.[key] !== false;
}

const avatarTemplates = '#character_template .avatar img, #user_avatar_template .avatar img';
function imageHints(on) {
    if (on) {
        for (const el of document.querySelectorAll(avatarTemplates)) {
            if (!el.hasAttribute('loading')) {
                el.setAttribute('loading','lazy');
                el.dataset.lsLazy='1';
            }
            if (!el.hasAttribute('decoding')) {
                el.setAttribute('decoding','async');
                el.dataset.lsDecode='1';
            }
        }
    } else {
        // Clones inherit the markers. Do not undo attributes changed later by another extension.
        for (const el of document.querySelectorAll('img[data-ls-lazy],img[data-ls-decode]')) {
            if (el.dataset.lsLazy && el.getAttribute('loading')==='lazy') el.removeAttribute('loading');
            if (el.dataset.lsDecode && el.getAttribute('decoding')==='async') el.removeAttribute('decoding');
            delete el.dataset.lsLazy; delete el.dataset.lsDecode;
        }
    }
}

// Limit input coalescing to known filter fields. Existing native debounce is kept.
function connectSearch(data) {
    const native = '#character_search_bar,#persona_search_bar,#world_info_search,#select_chat_search';
    const companion = 'input.stm-wi-search-input,input.stm-cw-dir-search,input.stm-cw-lib-search,input.stm-cw-book-jump-search-input,input.stm-prompt-search-input';
    const pending = new Map(), composing = new WeakSet(), held = new WeakSet();
    const accepts = el => el?.tagName === 'INPUT' && el.matches(native+','+companion) &&
        !(el.id==='character_search_bar' && busyOwner('characterSearchInputOptimizationEnabled'));
    function clear(el){
        const task = pending.get(el);
        if (!task) return;
        clearTimeout(task.timer);
        pending.delete(el);
        return task;
    }
    function commit(el){
        const task = clear(el);
        if (!task || !el.isConnected || composing.has(el) || el.value!==task.query) return;
        data.combined=Math.max(0,data.combined-1);
        el.dispatchEvent(new Event('input',{bubbles:true,composed:true}));
    }
    function queue(el,ms){
        clear(el);
        pending.set(el,{query:el.value,timer:setTimeout(()=>commit(el),ms)});
    }
    const act = event => {
        const el=event.target;
        if(!accepts(el)) return;
        switch(event.type){
            case 'compositionstart':
                clear(el); held.delete(el); composing.add(el); return;
            case 'compositionend':
                composing.delete(el);
                // Safari and Chromium differ on whether a final non-composing input follows.
                if(held.delete(el)) queue(el,0);
                return;
            case 'input':
                clear(el);
                if(!event.isTrusted){held.delete(el);return;}
                if(composing.has(el)||event.isComposing){
                    held.add(el);
                    event.stopImmediatePropagation();data.combined++;return;
                }
                if(el.matches(companion) && el.value && event.inputType!=='insertFromPaste'){
                    event.stopImmediatePropagation();data.combined++;queue(el,110);
                }
                return;
            case 'keydown':
                if(!event.isComposing && !composing.has(el) && event.key==='Enter')commit(el);
                return;
            case 'focusout':
                composing.delete(el);
                if(held.delete(el))queue(el,0);
                else commit(el);
        }
    };
    const events=['input','compositionstart','compositionend','keydown','focusout'];
    for(const type of events)document.addEventListener(type,act,true);
    return ()=>{
        for(const type of events)document.removeEventListener(type,act,true);
        for(const el of [...pending.keys()])commit(el);
    };
}

function historyOwner(){
    const chat=$('chat');
    const tt=globalThis.__TAURITAVERN__||globalThis.__TAURI_INTERNALS__||globalThis.__TT_CHAT_SURFACE__;
    if(tt || chat?.matches('[data-chat-surface],[data-tt-chat-surface],[data-tt-virtual],[data-virtualized="true"],[data-virtualized="1"],.tt-chat-surface') ||
        context()?.powerUserSettings?.chat_virtualization_enabled) return '宿主虚拟列表';
    const bai=busyOwner('longChatDomRenderOptimizationEnabled') || $('bai_bai_toolkit_long_chat_dom_render_style');
    if(document.body.classList.contains('stm-turbo-active'))return bai?'伴侣和柏宝箱':'伴侣';
    if(bai)return '柏宝箱';
    return '';
}

// One ResizeObserver for the first few compact rows of each visible list.
// The median is more robust than a single hard-coded height when using custom themes.
const groups=[
    ['characters','#rm_print_characters_block','.character_select,.group_select'],
    ['personas','#user_avatar_block','.avatar-container'],
    ['shelf','.jd-story-grid','.jd-story-card'],
    ['books',null,'.stm-wi-entry-card'],
    ['presets',null,'.stm-prompt-card'],
    ['world','#world_popup_entries_list','.world_entry'],
    ['saves','#select_chat_div','.select_chat_block_wrapper'],
    ['backups','.chatBackupsList','.chatBackupsListItem']
];
const expanded = '.is-expanded,.is-editing,.ui-sortable-helper,.ui-sortable-placeholder,.is-dragging,.is-open';
function attachDrawing(data, wants){
    const root=document.documentElement;
    const samples=new Set(), parents=new Map();
    const heights=new WeakMap();
    let tick=0, bulk=0, chatDirty=true, end=false, chat, watchDoc, watchChat, watchLists, timer=0;
    const oldRows=new Set();
    const removeRow=el=>{
        oldRows.delete(el);
        measure?.unobserve(el);
        el.removeAttribute('data-ls-past');
        el.style.removeProperty('--ls-history-h');
    };
    function tooComplex(el){
        return el.matches('.last_mes,.mes_editing,[mesid="0"],:focus-within') ||
            !!el.querySelector('iframe,video,canvas,object,embed,audio,textarea,.mes_text input,dialog,details[open],.mes_text img,.mes_media_wrapper:not(:empty),.mes_img_container:not(:empty)');
    }
    function updateSizes(){
        bulk=0;
        if(end)return;
        for(const [holder,group] of parents){
            const visible=group.items.filter(el=>el.isConnected&&!el.matches(expanded)&&
                !el.querySelector('.inline-drawer-icon.up')).map(el=>heights.get(el)).filter(h=>h>8 && h<780).sort((a,b)=>a-b);
            if (!visible.length)continue;
            const size=visible[Math.floor(visible.length/2)]+'px';
            if(holder.style.getPropertyValue('--ls-row-h')!==size)holder.style.setProperty('--ls-row-h',size);
        }
    }
    const measure=typeof ResizeObserver==='function'?new ResizeObserver(entries=>{
        if(end)return;
        let affected=false;
        for (const item of entries){
            const el=item.target, h=Math.round(item.contentRect.height*64)/64;
            if(oldRows.has(el)){
                if(h>0 && el.isConnected && !el.hasAttribute('data-ls-past')){
                    el.style.setProperty('--ls-history-h',h+'px');
                    el.dataset.lsPast='1';
                    measure.unobserve(el);
                }
            }else if(samples.has(el)){
                heights.set(el,h);affected=true;
            }
        }
        if(affected && !bulk)bulk=requestAnimationFrame(updateSizes);
    }):null;
    function retire(holder,group){
        holder.style.removeProperty('--ls-row-h');
        for(const el of group.items) { samples.delete(el);measure?.unobserve(el); }
        parents.delete(holder);
    }
    function lists(){
        const next = new Map();
        const wiFree=!busyOwner('worldInfoListOptimizationEnabled')&&!$('bai_bai_toolkit_world_info_entry_visibility_style');
        const savesFree=!busyOwner('chatListScrollOptimizationEnabled')&&!$('bai_bai_toolkit_fast_chat_list_scroll_style');
        const personaFree=!busyOwner('characterListAvatarLazyLoadEnabled')&&!$('bai_bai_toolkit_character_list_avatar_lazy_load_style');
        const characterFree=personaFree&&!$('bai_bai_toolkit_character_list_open_optimization_style');
        const enabled=wants('lists');
        root.toggleAttribute('data-ls-characters',enabled&&characterFree);
        root.toggleAttribute('data-ls-personas',enabled&&personaFree);
        root.toggleAttribute('data-ls-world',enabled&&wiFree);
        root.toggleAttribute('data-ls-saves',enabled&&savesFree);
        data.sharedLists=(!wiFree||!savesFree);
        if(enabled && measure)for(const [key,scope,match] of groups){
            if(key==='characters'&&!characterFree || key==='personas'&&!personaFree)continue;
            if((key==='world'&&!wiFree)||((key==='saves'||key==='backups')&&!savesFree))continue;
            const holder=scope?document.querySelector(scope):document.querySelector(match)?.parentElement;
            if(!holder || holder.children.length<10)continue;
            const items=[];
            for(let i=0;i<Math.min(10,holder.children.length)&&items.length<3;i++){
                const el=holder.children[i];
                if(el.matches(match)&&!el.matches(expanded))items.push(el);
            }
            if(items.length)next.set(holder,{key,items});
        }
        for(const [holder,group] of parents){
            const fresh=next.get(holder);
            if(!fresh || fresh.items.length!==group.items.length || fresh.items.some((el,i)=>el!==group.items[i]))retire(holder,group);
        }
        for(const [holder,group] of next)if(!parents.has(holder)){
            parents.set(holder,group);
            for(const el of group.items){samples.add(el);measure.observe(el);}
        }
    }
    function history(){
        const owner=historyOwner();
        const enabled=wants('past') && !owner && measure && chat && CSS.supports('selector(:has(*))');
        data.owner=owner;
        const keep=new Set();
        if(enabled && chat.children.length>=24){
            const all=Array.from(chat.children).filter(el=>el.classList.contains('mes'));
            if(all.length>=24)for(const el of all.slice(1,-6)){
                if(!tooComplex(el))keep.add(el);
            }
        }
        for(const el of oldRows)if(!keep.has(el))removeRow(el);
        for(const el of keep)if(!oldRows.has(el)){
            oldRows.add(el);
            measure.observe(el);
        }
        data.past=oldRows.size;
    }
    function run(){
        tick=0;
        if(end)return;
        if(chat!==$('chat')){
            watchChat?.disconnect();
            chat=$('chat');chatDirty=true;
            if(chat)watchChat?.observe(chat,{childList:true,attributes:true,attributeFilter:['class','data-virtualized','data-chat-surface','data-tt-chat-surface']});
        }
        lists();
        if(chatDirty || data.owner!==historyOwner()) { chatDirty=false; history(); }
    }
    function queue(){
        if(!end&&!tick)tick=requestAnimationFrame(run);
    }
    function onChat(){chatDirty=true;queue();}
    function later(){
        if(end)return;
        clearTimeout(timer);
        timer=setTimeout(queue,155);
    }
    if(typeof MutationObserver==='function'){
        watchChat=new MutationObserver(onChat);
        let previousTurbo=document.body.classList.contains('stm-turbo-active');
        watchDoc=new MutationObserver(records=>{
            const turbo=document.body.classList.contains('stm-turbo-active');
            const changed=turbo!==previousTurbo;
            previousTurbo=turbo;
            if(changed || records.some(r=>r.type==='childList' &&
                [...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1 &&
                    (n.id==='chat'||n.tagName==='DIALOG'||n.id?.startsWith('stm-')||n.classList.contains('chatBackupsList')))))queue();
        });
        watchDoc.observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
        watchLists=new MutationObserver(queue);
        for(const id of ['rm_print_characters_block','user_avatar_block','world_popup_entries_list','select_chat_div']){
            const el=$(id);
            if(el)watchLists.observe(el,{childList:true});
        }
    }
    function onFilter(e){
        if(e.target?.matches?.('input[type=search],.stm-wi-search-input,.stm-cw-lib-search,.stm-prompt-search-input'))later();
    }
    function onPanel(e){
        if(e.target?.closest?.('#top-settings-holder,#top-bar,.stm-topbar,.stm-wi-entry-card,.stm-prompt-card,.jd-bookshelf,.drawer-toggle,.mes_edit,.edit_textarea'))later();
    }
    document.addEventListener('input',onFilter,true);
    document.addEventListener('click',onPanel,true);
    queue();
    return {queue:onChat,stop(){
        end=true;clearTimeout(timer);cancelAnimationFrame(tick);cancelAnimationFrame(bulk);
        document.removeEventListener('input',onFilter,true);
        document.removeEventListener('click',onPanel,true);
        watchChat?.disconnect();watchDoc?.disconnect();watchLists?.disconnect();measure?.disconnect();
        for(const el of oldRows)removeRow(el);
        for(const [holder,group] of parents)retire(holder,group);
        root.removeAttribute('data-ls-characters');root.removeAttribute('data-ls-personas');
        root.removeAttribute('data-ls-world');root.removeAttribute('data-ls-saves');
        data.past=0;data.sharedLists=false;data.owner='';
    }};
}

function makeComfort(data,wants){
    let drawing=null, searchOff=null, hinted=false;
    function sync(){
        data.bai=!!globalThis.__baiBaiToolkitExtensionInstalled?.installed;
        data.avatarOwner=!!(busyOwner('characterListAvatarLazyLoadEnabled')||$('bai_bai_toolkit_character_list_avatar_lazy_load_style'));
        const next=wants('avatars')&&!data.avatarOwner;
        if(next!==hinted){ imageHints(next);hinted=next; }
        if(wants('ime'))searchOff ||= connectSearch(data);
        else if(searchOff){searchOff();searchOff=null;}
        if(data.renderSupported && (wants('lists')||wants('past'))){
            drawing ||=attachDrawing(data,wants);
            drawing.queue();
        }else if(drawing){drawing.stop();drawing=null;}
    }
    return {sync,refresh:()=>drawing?.queue()};
}

function makeRuntime() {
    let prefs = loadPrefs(), alive = false, ready = false, stageDone=false, epoch = 0, style, button, host, cancelPreload;
    let installedDuration, savedDuration, cachedPanel, panelLoad, native = false;
    const cleanup = [];
    let tracking=null;
    const data = { boot:{planned:0,observed:0,entryErrors:0,blocks:[],gaps:[],initialized:null,bundleMs:null,pendingTitle:'',lastTitle:'',manifests:0,manifestMs:null,limit:0,ahead:0,end:null,slowest:[],childHints:0,langHints:0,saved:0},start:t0, ready:null, hints:0, loaded:0, failed:0, launchNote:'尚未启用', maxGap:0, frames:0, stalls:0,
        combined:0, past:0, owner:'', bai:false, avatarOwner:false, sharedLists:false, since:0, costs:new Map(), canTrace:false, volatile:false, renderSupported:!!globalThis.CSS?.supports?.('content-visibility','auto') && CSS.supports('contain-intrinsic-block-size','auto 66px') };
    const active = () => alive && prefs.mode !== 'off';
    const comfort = makeComfort(data,key=>active() && stageDone && prefs[key]);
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
        if (!active()) cancelPreload?.();
        if (!active()) cachedPanel?.pause?.();
        comfort.sync();
        if (button) button.lastElementChild.textContent = ({off:'已暂停',daily:'日常',fast:'轻快'})[prefs.mode] + '  ›';
    }
    function change(patch){
        const prev=prefs;
        prefs=clean({...prefs,...patch});
        if ((prev.launch&&!prefs.launch)||(prev.learn&&!prefs.learn))cancelPreload?.();
        if (!prefs.learn||!prefs.launch){dropPlan(); data.boot.saved=0;}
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
    function reset() {data.combined=data.frames=data.maxGap=data.stalls=0;data.costs.clear();data.since=now();}
    function stopFrame(){cancelAnimationFrame(raf);raf=last=until=0;}
    function endStage(){
        stageDone=true;
        if(active() && data.boot.end==null){
            data.boot.end=now();data.boot.touch?.('account');
        }
        cancelPreload?.('done');
        cancelPreload=null;
    }
    function complete(){
        if(!alive || ready)return;
        ready=true;
        data.ready=now();data.since=data.ready;
        endStage();
        tracking?.finish();tracking=null;
        comfort.sync();
        observeSlowFrames(data,cleanup);
        mount();
        applyDuration();
    }
    function open(section=''){
        if(!alive)return;
        comfort.sync();
        if(cachedPanel){cachedPanel.open(section);return;}
        if(panelLoad)return panelLoad;
        const version=epoch;
        panelLoad=import('./panel.js?v=1.2.0').then(mod=>{
            if(!alive || version!==epoch)return;
            cachedPanel=mod.createPanel({prefs:()=>prefs,data,change,reset,defaults:DEFAULTS,native,forget:()=>{dropPlan();data.boot.saved=0;}});
            cachedPanel.open(section);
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
        if(!ready&&active()){
            try { tracking=trackBoot(data,prefs.progress); } catch { tracking=null; }
        }
        if(!isNative || ready) {stageDone=true;comfort.sync();}
        if(isNative) {
            // Import the same already running ESM instances. No entry code of other extensions is imported here.
            const ext = active() && !ready ? import('/scripts/extensions.js') : Promise.resolve(null);
            Promise.all([ext,import(firstScript.src)]).then(([e,h])=>{
                if(!alive || version!==epoch)return;
                host=h;
                applyDuration();
                if(!ready && !stageDone && active() && e)
                    return warmStartup(e,h,data,decodeURIComponent(owner),prefs,
                        ()=>alive && !stageDone && !ready && version===epoch && active(),
                        stop=>{cancelPreload=stop;});
            }).catch(()=>{data.launchNote='宿主接口未就绪，沿用原生加载';});
        } else if(!isNative)data.launchNote='兼容模式，仅使用界面优化';
        if(ready)observeSlowFrames(data,cleanup);
        bind(types.APP_READY,complete);
        bind(types.APP_INITIALIZED,()=>{
            if(!alive)return;
            endStage();
            data.boot.initialized=now();data.boot.touch?.('finish');
            mount();comfort.sync();applyDuration();
        });
        bind(types.THEME_UPDATED,applyDuration);
        for (const key of ['CHAT_CHANGED','CHAT_LOADED','WORLDINFO_UPDATED','MESSAGE_UPDATED','MESSAGE_EDITED','MORE_MESSAGES_LOADED','GENERATION_ENDED','CHARACTER_PAGE_LOADED']){
            bind(types[key], comfort.refresh);
        }
        // No full settings event listener. Frequent background saves should not cause list work.
        bind(types.EXTENSION_SETTINGS_LOADED, ()=>{endStage();comfort.sync();});
        const motionPref = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        if(motionPref?.addEventListener)listen(motionPref,'change',applyDuration);
        const nativeMotion=$('reduced_motion');
        if(nativeMotion)listen(nativeMotion,'input',()=>queueMicrotask(()=>{if(alive)applyDuration()}));
        for(const e of ['pointerdown','scroll','input'])listen(document,e,sample,{passive:true,capture:true});
        listen(document,'visibilitychange',stopFrame);
        mount();
        if(!stageDone){
            // If a customized client misses initialization events, resume UI work without delaying its loader.
            const fallback=setTimeout(()=>{if(alive&&!stageDone){stageDone=true;comfort.sync();}},12000);
            cleanup.push(()=>clearTimeout(fallback));
        }
        const parser=ctx.SlashCommandParser;
        if(parser?.addCommandObject && ctx.SlashCommand?.fromProps && !parser.commands?.lightstep){
            try { parser.addCommandObject(ctx.SlashCommand.fromProps({
                name:'lightstep',helpString:'查看流畅设置与长帧。输入 /lightstep start 直达启动分析。',
                callback:(_args,value)=>{globalThis[KEY]?.open(String(value||'').trim().toLowerCase()==='start'?'start':'');return '';}
            })); } catch { /* Drawer remains available on legacy clients. */ }
        }
    }
    function disable(){
        if(!alive)return;
        alive=false;epoch++;
        tracking?.finish();tracking=null;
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

