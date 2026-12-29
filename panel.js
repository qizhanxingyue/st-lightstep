// Loaded only the first time the settings sheet is requested.
const html = `
<style>
:host{--bg:#f6f8f6;--fg:#172e2c;--muted:#536864;--card:#fff;--line:#dbe3df;--accent:#086454;--soft:#dff1e9;--dim:#b0bcb9;--ctrl:#edf1ef;--ok:white;display:block;color:var(--fg);font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;text-align:left;color-scheme:light}
@media(prefers-color-scheme:dark){:host{--bg:#151f20;--fg:#eef8f5;--muted:#adc2bf;--card:#1e2b2b;--line:#334645;--accent:#84e4c7;--dim:#6e8783;--soft:#24443b;--ctrl:#233634;--ok:#163e34;color-scheme:dark}}
*{box-sizing:border-box}
button,select,input{font:inherit;cursor:pointer;margin:0;color:inherit;touch-action:manipulation}
button{border:0;background:none;border-radius:10px;font-weight:550;padding:9px 12px}
button:focus-visible,summary:focus-visible,input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
button:hover{background:var(--soft)}
.features{margin-top:12px;padding:0 14px;background:var(--card);border:1px solid var(--line);border-radius:14px}
.features summary{padding:12px 0;font-size:14px;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px}
.features summary::-webkit-details-marker{display:none}
.features summary::after{content:'＋';font-size:16px;line-height:1}
.features[open] summary::after{content:'−'}
.features[open] summary{border-bottom:1px solid var(--line)}
.features .row{padding:10px 0}
.features .row small{line-height:1.45}
#coop{margin:0 0 12px;background:var(--soft);padding:9px 11px;border-radius:9px;color:var(--fg)}
.startup .tabs{margin-top:3px}
.startup .tabs button{font-size:13px;min-height:35px}
.startup .tabs button:disabled{opacity:.5;cursor:default}
.startup .stats b{font-size:16px}
.startup .stats{margin:8px 0}
.startup .bar{margin:3px 0 9px;font-size:12px;color:var(--muted)}
.startup .bar button{font-size:12px}
#bootDetails{margin:6px 0 0;padding-bottom:10px}
#bootDetails h3{font-size:13px;padding-top:8px;border-top:1px solid var(--line)}
#slowBoot .bootrow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;font-size:12px;margin:9px 0;align-items:center}
#slowBoot span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#slowBoot b{font-variant-numeric:tabular-nums;font-size:12px}
#slowBoot i{display:block;margin-top:4px;background:var(--ctrl);height:4px;border-radius:8px;grid-column:1/-1;overflow:hidden}
#slowBoot em{display:block;height:100%;background:var(--accent);border-radius:inherit}
#bootMode{margin:8px 0}
#stages{font-variant-numeric:tabular-nums;background:var(--soft);padding:10px 12px;border-radius:12px}
#stages .bar{margin:0;color:var(--fg)}#stages h3{font-size:13px}#bootTime{font:650 18px/1.2 system-ui;color:var(--accent)}
#parts{height:7px;display:flex;gap:2px;overflow:hidden;border-radius:7px;margin:10px 0}
.stage{display:flex;align-items:center;gap:6px;font-size:12px;padding:2px 0}
.stage b{margin-left:auto;white-space:nowrap}
.stage:before{content:'';width:8px;height:8px;flex:none;border-radius:4px}
#parts i:nth-child(1),.stage:has(#beforeTime):before{background:#719cc9}
#parts i:nth-child(2),.stage:has(#extensionTime):before{background:#249680}
#parts i:nth-child(3),.stage:has(#tailTime):before{background:#c99054}
#advice{font-size:12px;color:var(--fg);margin:7px 0}
#requests{margin:0;padding:0 0 8px;border-top:1px solid var(--line)}
#requests summary{font-size:13px}
#topRequests .bar{margin:5px 0;color:var(--fg)}
#topRequests b{white-space:nowrap}
#topRequests span{overflow-wrap:anywhere}
#trace{margin:12px 0 3px;padding:10px 12px;border:1px solid var(--line);border-radius:12px}
#trace[hidden]{display:none}
#trace .bar{font-size:12px;margin:6px 0 0;overflow-wrap:anywhere}
#trace b{font-weight:600;white-space:nowrap;color:var(--accent)}
#trace h3{font-size:13px}
main{background:var(--bg);border:1px solid var(--line);border-radius:20px;overflow:hidden}
header,footer,.row,.bar{display:flex;align-items:center;gap:12px}
header,footer{padding:13px 18px;justify-content:space-between}
header{border-bottom:1px solid var(--line)}
h2,h3,p{margin:0}h2{font-size:19px;letter-spacing:.04em;display:flex;gap:9px;align-items:center}
h2 svg{width:29px;height:29px;color:var(--accent)}h2 small{font:600 10px/1.2 system-ui;letter-spacing:.12em;color:var(--muted)}
h3{font-size:14px;font-weight:650}
#close{padding:0;width:36px;height:36px;display:grid;place-items:center;font-size:22px;color:var(--muted);background:var(--ctrl)}
.page{padding:15px 17px 12px;max-height:calc(90vh - 134px);max-height:calc(91dvh - 134px);overflow-y:auto;overscroll-behavior:contain}
.tabs{background:var(--ctrl);padding:4px;display:flex;gap:4px;border-radius:14px}
.tabs button{flex:1;min-height:40px;padding:7px 2px;font-size:15px;color:var(--muted)}
.tabs button[aria-pressed=true],#done{background:var(--accent);color:var(--ok)}
#hint{min-height:24px;margin:9px 2px 13px;color:var(--muted);font-size:13px}
.box{background:var(--card);border-radius:15px;border:1px solid var(--line);padding:0 14px}
.row{justify-content:space-between;padding:12px 0;font-size:14px;font-weight:600;cursor:pointer}
.row+.row,.row.split{border-top:1px solid var(--line)}
.row span{min-width:0}.row small,p,.note{display:block;font-size:12px;line-height:1.58;font-weight:400;color:var(--muted);margin-top:3px;overflow-wrap:anywhere}
input[type=checkbox]{flex:none;-webkit-appearance:none;appearance:none;width:41px;height:25px;border-radius:30px;background:var(--dim);border:none;padding:3px}
input[type=checkbox]::before{display:block;content:"";width:19px;height:19px;border-radius:50%;background:white}
input:checked{background:var(--accent)}
input:checked::before{transform:translateX(16px);background:var(--ok)}
input:disabled{opacity:.4;cursor:default}
.bar{justify-content:space-between;margin:12px 1px 6px}
.bar button,footer button{font-size:13px}
.bar button{color:var(--accent);padding:8px}
.stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;padding:12px 4px;background:var(--soft);border-radius:14px}
.stats span{display:block;text-align:center;font-size:11px;color:var(--muted)}
.stats b{display:block;font:650 19px/1.45 system-ui;font-variant-numeric:tabular-nums;color:var(--fg);letter-spacing:-.04em}
#note,.note{margin:8px 1px 0}details{margin-top:12px}summary{cursor:pointer;color:var(--accent);padding:6px 0;list-style-position:inside;font-size:13px;font-weight:600}
footer{border-top:1px solid var(--line);padding:10px 16px;min-height:60px}footer button{color:var(--muted)}#done{min-width:97px}
#save{color:var(--muted);font-size:11px;margin-right:auto}
@media(max-width:370px){.page{padding:12px}header,footer{padding:10px 12px}.row{gap:8px}.stats b{font-size:16px}#save,h2 small{display:none}.box{padding:0 11px}}
</style>
<main>
<header><h2><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 28 26 8M11 23C8 6 23 6 31 5c-1 11-4 23-19 20M17 17h10M5 16H2M7 10H4"/></svg>轻步<small>LIGHTSTEP　1.2</small></h2><button id="close" aria-label="关闭">×</button></header>
<section class="page">
<div class="tabs" role="group" aria-label="流畅模式"><button data-mode="off">暂停</button><button data-mode="daily">日常</button><button data-mode="fast">轻快</button></div>
<p id="hint" role="status"></p>
<div class="box">
<label class="row"><span>缩短菜单动画<small>加快面板与按钮响应，尊重系统减弱动态效果设置。</small></span><input type="checkbox" id="motion"></label>
<label class="row"><span>精简界面特效<small>降低模糊、阴影等绘制开销。</small></span><input type="checkbox" id="paint"></label>
<label class="row"><span>长列表按需绘制<small id="listInfo">按实测行高为角色、人设、预设、世界书和存档列表留位。</small></span><input type="checkbox" id="lists"></label>
<label class="row"><span>启动预载<small>让同站扩展、样式和语言包提前下载。</small></span><input type="checkbox" id="launch"></label>
</div>
<details class="features startup" id="launchBox">
<summary id="bootTitle">多插件启动与耗时</summary>
<div class="tabs" role="group" aria-label="启动策略">
<button data-strategy="gentle">保守</button><button data-strategy="auto">自动</button><button data-strategy="many">多插件</button>
</div>
<p id="bootMode"></p>
<div id="stages">
  <div class="bar"><h3>页面打开到酒馆就绪</h3><b id="bootTime">—</b></div>
  <div id="parts" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="stage"><span>轻步启动前</span><b id="beforeTime">—</b></div>
  <div class="stage"><span>后续扩展加载</span><b id="extensionTime">—</b></div>
  <div class="stage"><span>角色、背景等初始化与收尾</span><b id="tailTime">—</b></div>
</div>
<p id="bootStats"></p>
<p id="advice"></p>
<div id="bootDetails"><h3>入口等待时间较长的扩展</h3><div id="slowBoot"></div><p>含下载、依赖与执行等待，各项可能重叠。不代表这项扩展导致了卡顿。</p></div>
<p id="gapNote" hidden></p><details id="requests"><summary>查看初始化资源耗时</summary>
<div id="topRequests"></div><p>每类显示最慢的一次完成时间，含并行下载和排队，不能直接相加。浏览器可能只保留部分早期记录。</p></details>
<label class="row split"><span>初始化进度<small>在原生初始化界面显示当前步骤，不跳过酒馆的就绪检查。</small></span><input type="checkbox" id="progress"></label>
<label class="row split"><span>记住启动依赖<small>只在本机记住扩展版本与少量同站脚本、模板路径。升级后重学，不保存正文。</small></span><input type="checkbox" id="learn"></label>
<div class="bar"><span id="savedCount" role="status"></span><button id="forgetPaths" type="button">清除记录</button></div>
</details>
<details class="features" id="extra">
<summary>中文搜索、头像与长聊天</summary>
<label class="row"><span>中文搜索合并<small>拼音选字后再筛选。伴侣搜索框快速连输时合并刷新，不处理聊天输入。</small></span><input type="checkbox" id="ime"></label>
<label class="row"><span>头像按需加载<small>为新建的原生角色与人设列表头像启用浏览器懒加载和异步解码。</small></span><input type="checkbox" id="avatars"></label>
<label class="row"><span>长聊天按需绘制<small>从 24 楼起，仅处理屏幕外普通旧楼。保留首楼和最近 6 楼，不改聊天内容。</small></span><input type="checkbox" id="past"></label>
<p id="coop"></p>
</details>
<div class="bar"><h3>本页实测</h3><button id="clear">清空交互记录</button></div>
<div class="stats"><span><b id="loaded">—</b>预载成功 / 发起</span><span><b id="stalls">—</b>长帧 > 50 ms</span><span><b id="gap">—</b>最长帧间隔</span></div>
<p id="note"></p>
<section id="trace" hidden><h3>卡顿线索 · 慢帧中的脚本</h3><div id="suspects"></div><p>按脚本累计耗时排列。参与慢帧不一定是卡顿的主因。</p></section>
<details><summary>分词预热与统计说明</summary>
<p>帧间隔仅在点击、输入、滚动后的短时间采样。关闭这个面板，操作一会儿，再打开查看。预载次数不代表节省的请求数。</p><p id="traceInfo"></p>
<label class="row"><span>空闲时预热分词 · 本页<small>仅标准聊天补全。会将最近最多 4 条非隐藏纯文本消息交给当前酒馆服务器分词，复用原生缓存。不会调用模型。可能增加少量请求，刷新后关闭。</small></span><input type="checkbox" id="warm"></label>
<p id="warmNote"></p>
</details>
</section>
<footer><button id="reset">恢复默认</button><span id="save">本机自动保存</span><button id="done">完成</button></footer>
</main>`;


// Explicit opt-in, per page only. Let the host own its normal token cache.
// No drafts, hidden messages, media, raw model calls or private cache writes.
function createWarm(native) {
    const ctx=()=>globalThis.SillyTavern?.getContext?.();
    const supported=()=>native && ctx()?.mainApi==='openai' &&
        typeof ctx()?.isGenerating==='function' && !navigator.connection?.saveData;
    const cleanups=[];
    let running=false, serial=0, timer=0, idle=0, lastTouch=0;
    let note='默认关闭。仅当消息和实际提示词一致时，原生缓存才可能命中。';
    function cancel(){
        ++serial;
        clearTimeout(timer);
        if(idle)window.cancelIdleCallback?.(idle);
        timer=idle=0;
    }
    const key=c=>[c?.characterId,c?.groupId,c?.getCurrentChatId?.()||c?.chatId,c?.getTokenizerModel?.()].join('|');
    function queue(){
        cancel();
        if (!running || !supported() || document.hidden) return;
        const ticket=serial;
        const current=ctx();
        if (!(current.getCurrentChatId?.()||current.chatId))return;
        const target=key(current);
        let index=current.chat?.length-1, count=0;
        const oldest=Math.max(0,index-7);
        const valid=()=>running && ticket===serial && supported() && !document.hidden && target===key(ctx());
        function schedule(delay){
            if(!valid())return;
            timer=setTimeout(()=>{
                const invoke=()=>{idle=0;void step().catch(()=>{ if(valid()) note='宿主未提供分词服务，已跳过。'; });};
                if (window.requestIdleCallback) idle=requestIdleCallback(invoke);
                else invoke();
            },delay);
        }
        async function step(){
            if(!valid() || ctx().isGenerating())return;
            if(performance.now()-lastTouch<1250){schedule(1450);return;}
            const mod=await import('/scripts/tokenizers.js');
            if(!valid() || ctx().isGenerating() || typeof mod.countTokensOpenAIAsync!=='function')return;
            while(index>=oldest && count<4) {
                const msg=ctx().chat?.[index--];
                if(!msg || msg.is_system || msg.is_hidden || msg.extra?.is_hidden || msg.extra?.media?.length ||
                    msg.extra?.file || msg.extra?.files?.length || msg.extra?.image || msg.extra?.audio ||
                    msg.extra?.video || msg.extra?.hidden || msg.extra?.tool_invocations || typeof msg.mes!=='string' ||
                    !msg.mes.trim() || msg.mes.length>8000 || typeof msg.is_user!=='boolean')continue;
                await mod.countTokensOpenAIAsync({role:msg.is_user?'user':'assistant',content:msg.mes},true);
                if(!valid())return;
                count++;
                note='最近一轮已核对 '+count+' 条，包含原有缓存。';
                if(count<4 && index>=oldest)schedule(320);
                return;
            }
        }
        schedule(1800);
    }
    const touch=()=>{lastTouch=performance.now();};
    function set(on){
        cancel();
        for(const off of cleanups.splice(0))off();
        running=Boolean(on && supported());
        if(!running){note='已关闭。刷新后也会保持关闭。';return;}
        note='已开启。切档或回复完成后，等操作停止再核对。';
        const c=ctx(),src=c.eventSource,types=c.eventTypes||c.event_types||{};
        const bind=(name,callback)=>{
            if(!name || !src?.on)return;
            src.on(name,callback);
            cleanups.push(()=>{if(src.removeListener)src.removeListener(name,callback);else src.off?.(name,callback);});
        };
        bind(types.CHAT_CHANGED,queue);
        bind(types.GENERATION_STARTED,cancel);
        bind(types.GENERATION_ENDED,queue);
        for (const type of ['input','pointerdown','scroll']) {
            document.addEventListener(type,touch,{capture:true,passive:true});
            cleanups.push(()=>document.removeEventListener(type,touch,true));
        }
        document.addEventListener('visibilitychange',queue);
        cleanups.push(()=>document.removeEventListener('visibilitychange',queue));
        queue();
    }
    return {get supported(){return supported();}, get enabled(){return running;}, get note(){return note;}, set};
}

export function createPanel({prefs,data,change,reset,defaults,native,forget}) {
    const warm = createWarm(native);
    const dialog=document.createElement('dialog');
    dialog.id='lightstep-dialog';
    dialog.setAttribute('aria-label','轻步流畅优化');
    dialog.style.cssText='width:min(440px,calc(100vw - 22px))!important;max-height:96vh!important;max-width:none!important;margin:auto!important;border:0!important;padding:0!important;border-radius:20px!important;overflow:hidden!important;box-shadow:0 18px 70px #00181740!important;background:transparent!important;inset:0!important;height:fit-content!important';
    const container=document.createElement('div');
    dialog.append(container);
    const root=container.attachShadow({mode:'open'});
    root.innerHTML=html;
    const byId=id=>root.getElementById(id);
    const tabs=Array.from(root.querySelectorAll('button[data-mode]'));
    const policies=Array.from(root.querySelectorAll('[data-strategy]'));
    const sec=value=>Number.isFinite(value)?(value/1000).toFixed(2)+' s':'—';
    function drawBoot(c){
        const b=data.boot, inactive=c.mode==='off'||!c.launch;
        for(const btn of policies){
            btn.disabled=inactive;
            btn.setAttribute('aria-pressed',String(btn.dataset.strategy===c.strategy));
        }
        byId('bootTitle').textContent=b.planned?'启动分析 · '+b.observed+' 个扩展入口':'启动分析与预载';
        byId('bootMode').textContent=inactive?'启动预载已关闭。下次刷新后按原生方式加载。':({
            gentle:'限制提前下载数量，适合网络慢或设备发热时使用。',
            auto:'24 个扩展起自动加大预载范围，慢网或低内存时收窄。',
            many:'优先扩大预载范围。省流量和慢网保护仍生效。'
        })[c.strategy]+' 设置下次刷新生效。';
        const a=data.start, running=b.end!==null&&b.end>=a&&data.ready!==null&&data.ready>=b.end;
        const t=running?[a,b.end-a,data.ready-b.end]:[0,0,0];
        byId('beforeTime').textContent=sec(a);
        byId('tailTime').textContent=sec(running?t[2]:null);
        byId('parts').hidden=!running;
        root.querySelectorAll('#parts i').forEach((bar,i)=>bar.style.width=100*t[i]/Math.max(data.ready,1)+'%');
        byId('progress').checked=c.progress;byId('progress').disabled=c.mode==='off';
        const main=t.indexOf(Math.max(...t));
        const summaryHint=[
            '等待主要发生在轻步运行前。检查网络、版本检查、酒馆设置与清单请求。',
            '扩展阶段最长。下方可对照加载较慢的入口，耗时包含依赖与等待。',
            '扩展后等待最长。请对照角色、背景及账户资料的资源耗时。'
        ];
        byId('advice').textContent=!running?'这次未取得完整启动事件，刷新后再看。':
            data.ready<2500?'这次启动各阶段耗时较短。':summaryHint[main];
        byId('requests').hidden=!b.blocks.length;
        byId('topRequests').replaceChildren(...b.blocks.map(g=>{
            const row=document.createElement('div'),label=document.createElement('span'),val=document.createElement('b');
            row.className='bar';label.textContent=g.label+' × '+g.count+(g.errors?'（'+g.errors+' 次错误）':'');
            val.textContent=g.max<1000?g.max+' ms':sec(g.max);row.append(label,val);return row;
        }));
        byId('extensionTime').textContent=sec(b.end===null?null:b.end-data.start);
        byId('bootTime').textContent=sec(data.ready);
        let summary=[];
        if(b.bundleMs!==null)summary.push('柏宝库合并清单 '+sec(b.bundleMs));
        else if(b.manifests)summary.push(b.manifests+' 份清单跨度 '+sec(b.manifestMs));
        else if(b.bundled)summary.push('检测到柏宝库静态加速');
        if(b.limit)summary.push('本次最多提前 '+b.ahead+' 个扩展，同时发起 '+b.limit+' 项预载');
        if(b.langHints||b.childHints)summary.push('含 '+b.langHints+' 份语言包、'+b.childHints+' 个已知依赖');
        if(b.entryErrors)summary.push(b.entryErrors+' 个入口资源报错');
        byId('bootStats').textContent=summary.length?summary.join('。')+'。':'';
        byId('learn').checked=c.learn;
        byId('learn').disabled=inactive;
        byId('savedCount').textContent=b.saved===-1?'当前浏览器不允许保存':b.saved>0?'本次记住 '+b.saved+' 条路径':'本次未保存路径';
        byId('gapNote').hidden=!b.gaps.length;
        if(b.gaps.length)byId('gapNote').textContent='入口响应后仍有等待：'+b.gaps.map(g=>g.title+' 之后 '+sec(g.time)).join('，')+'。这段可能包含扩展初始化、下一项语言包或其他任务。';
        byId('bootDetails').hidden=!b.slowest.length;
        byId('slowBoot').replaceChildren(...b.slowest.map(item=>{
            const row=document.createElement('div'),label=document.createElement('span'),time=document.createElement('b');
            const line=document.createElement('i'),bar=document.createElement('em');
            row.className='bootrow';
            label.textContent=item.title;label.title=item.title;
            time.textContent=item.time+' ms';
            bar.style.width=Math.max(1,100*item.time/Math.max(1,b.slowest[0].time))+'%';
            line.append(bar);row.append(label,time,line);return row;
        }));
    }
    function draw(){
        const c=prefs();
        const off=c.mode==='off';
        drawBoot(c);
        for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.mode===c.mode));
        byId('hint').textContent={
            off:'已恢复原生绘制与动画。已下载的资源会保留在本页。',
            daily:'减少界面等待，保留主要动效。',
            fast:'进一步减少文字发光和背景动画，优先保证操作响应。',
        }[c.mode];
        for(const k of ['launch','paint','lists','motion','ime','avatars','past']){
            byId(k).checked=c[k];
            byId(k).disabled=off || (k==='lists'&&!data.renderSupported);
        }
        if(!data.renderSupported)byId('lists').checked=false;
        if(!data.renderSupported)byId('listInfo').textContent='当前浏览器不支持按需绘制，已自动跳过。';
        const pastSupported=data.renderSupported && typeof ResizeObserver==='function' && globalThis.CSS?.supports?.('selector(:has(*))');
        byId('past').disabled=off||!pastSupported;
        if(!pastSupported)byId('past').checked=false;
        const notes=[];
        if(off)notes.push('轻步已暂停。');
        else{
            if(data.bai)notes.push('已检测到柏宝箱，轻步会跳过已接管的项目。');
            if(c.lists && data.sharedLists)notes.push('部分原生列表由柏宝箱管理。');
            if(c.avatars && data.avatarOwner)notes.push('头像由柏宝箱管理。');
            if(c.past && data.owner==='伴侣和柏宝箱') notes.push('伴侣和柏宝箱均启用了长聊天优化，轻步已让出。若滚动跳位，建议两者只留一个。');
            else if(c.past)notes.push(!pastSupported?'浏览器不支持长聊天按需绘制。':data.owner?'聊天楼层由'+data.owner+'管理。':data.past?'轻步已为 '+data.past+' 条普通旧楼保留高度。':'当前没有需要优化的普通旧楼。');
            if(c.ime)notes.push('本页已合并 '+data.combined+' 次中间输入。');
        }
        byId('coop').textContent=notes.join('');
        byId('coop').hidden=!notes.length;
        byId('save').textContent=data.volatile?'仅本页生效':'本机自动保存';
        byId('loaded').textContent=data.hints?data.loaded+' / '+data.hints:'—';
        byId('stalls').textContent=data.frames?data.stalls+' 次':'—';
        byId('gap').textContent=data.frames?Math.round(data.maxGap)+' ms':'—';
        byId('note').textContent=data.launchNote+(data.failed?'，有 '+data.failed+' 项预载未完成':'')+'。'+(data.ready!==null?'轻步启动至酒馆就绪 '+((data.ready-data.start)/1000).toFixed(2)+' 秒。':'')+'';
        const top=Array.from(data.costs.values()).sort((a,b)=>b.total-a.total).slice(0,3);
        byId('trace').hidden=!top.length;
        byId('suspects').replaceChildren(...top.map(item=>{
            const row=document.createElement('div'),label=document.createElement('span'),time=document.createElement('b');
            row.className='bar'; label.textContent=item.label;
            time.textContent=Math.round(item.total)+' ms · '+item.frames+' 帧';row.append(label,time);
            return row;
        }));
        byId('traceInfo').textContent=data.canTrace?'如有可识别的慢帧脚本，本页会列出前三项。':'该浏览器仅显示帧间隔，不支持按脚本分类。';
        byId('warm').checked=warm.enabled;
        byId('warm').disabled=off||(!warm.supported && !warm.enabled);
        byId('warmNote').textContent=!warm.supported?'此客户端或当前连接不支持原生预热。':warm.note;
    }
    for (const k of ['launch','paint','lists','motion','ime','avatars','past'])byId(k).onchange=()=>{change({[k]:byId(k).checked});draw();};
    for(const b of tabs)b.onclick=()=>{change({mode:b.dataset.mode});draw();};
    for(const button of policies)button.onclick=()=>{change({strategy:button.dataset.strategy});draw();};
    byId('progress').onchange=()=>{change({progress:byId('progress').checked});draw();};
    byId('learn').onchange=()=>{change({learn:byId('learn').checked});draw();};
    byId('forgetPaths').onclick=()=>{forget();draw();byId('savedCount').textContent='已清除，下次可重新学习';};
    byId('warm').onchange=()=>{warm.set(byId('warm').checked);draw();};
    byId('clear').onclick=()=>{reset();draw();};
    byId('reset').onclick=()=>{warm.set(false);forget();change(defaults);reset();draw();};
    byId('done').onclick=byId('close').onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    for(const section of root.querySelectorAll('details'))section.addEventListener('toggle',event=>{
        if (event.target.open){draw(); event.target.scrollIntoView({block:event.target.id==='launchBox'?'start':'nearest'});}
    });
    document.body.append(dialog);
    return {
        visible:()=>dialog.open,
        open(section){
            if(!dialog.isConnected)document.body.append(dialog);
            draw();
            if(!dialog.open)dialog.showModal();
            const box=byId('launchBox');
            if(section==='start'){
                box.open=true;
                box.scrollIntoView({block:'start'});
            }else root.querySelector('.page').scrollTop=0;
        },
        pause(){warm.set(false);},
        destroy(){warm.set(false);if(dialog.open)dialog.close();dialog.remove();}
    };
}

