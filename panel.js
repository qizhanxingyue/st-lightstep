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
<header><h2><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 28 26 8M11 23C8 6 23 6 31 5c-1 11-4 23-19 20M17 17h10M5 16H2M7 10H4"/></svg>轻步<small>LIGHTSTEP　1.1</small></h2><button id="close" aria-label="关闭">×</button></header>
<section class="page">
<div class="tabs" role="group" aria-label="流畅模式"><button data-mode="off">暂停</button><button data-mode="daily">日常</button><button data-mode="fast">轻快</button></div>
<p id="hint" role="status"></p>
<div class="box">
<label class="row"><span>缩短菜单动画<small>加快面板与按钮响应，尊重系统减弱动态效果设置。</small></span><input type="checkbox" id="motion"></label>
<label class="row"><span>精简界面特效<small>降低模糊、阴影等绘制开销。</small></span><input type="checkbox" id="paint"></label>
<label class="row"><span>长列表按需绘制<small id="listInfo">按实测行高为角色、人设、预设、世界书和存档列表留位。</small></span><input type="checkbox" id="lists"></label>
<label class="row"><span>启动预载<small>提前下载扩展入口。下次刷新生效。</small></span><input type="checkbox" id="launch"></label>
</div>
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

export function createPanel({prefs,data,change,reset,defaults,native}) {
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
    function draw(){
        const c=prefs();
        const off=c.mode==='off';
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
    byId('warm').onchange=()=>{warm.set(byId('warm').checked);draw();};
    byId('clear').onclick=()=>{reset();draw();};
    byId('reset').onclick=()=>{warm.set(false);change(defaults);reset();draw();};
    byId('done').onclick=byId('close').onclick=()=>dialog.close();
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
    for(const section of root.querySelectorAll('details'))section.addEventListener('toggle',event=>{
        if (event.target.open){draw(); event.target.scrollIntoView({block:'nearest'});}
    });
    document.body.append(dialog);
    return {
        visible:()=>dialog.open,
        open(){
            if(!dialog.isConnected)document.body.append(dialog);
            draw();
            if(!dialog.open)dialog.showModal();
            root.querySelector('.page').scrollTop=0;
        },
        pause(){warm.set(false);},
        destroy(){warm.set(false);if(dialog.open)dialog.close();dialog.remove();}
    };
}

