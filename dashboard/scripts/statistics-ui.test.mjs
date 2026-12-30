import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {createHash,webcrypto} from 'node:crypto';
import {projectMatch,projectSnapshot,workspaceIndex} from '../worker/storage.mjs';
import {mountPlayers,renderPlayers,getPlayersViewModel} from '../ui/players.js';
import {nativeClipKey,nativeArtifactMatches} from '../ui/native-render.js';
import {syncResult} from '../ui/sync.js';
import {locale,t} from '../ui/locale.js';
const source=(await fs.readFile(new URL('../ui/app.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').split("document.addEventListener('click',event=>{")[0];
const owner='76561198000000000',friend='76561198000000001';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const plain=value=>JSON.parse(JSON.stringify(value));
const metricJSON=value=>JSON.stringify(value,(key,child)=>['events','trace','_cs2_deferred','detail_ref','statistics_ref'].includes(key)?undefined:child);
function fixture(count=3,revision='e'.repeat(64),withAim=false){
  const matches=Array.from({length:count},(_,i)=>{
    const rounds=['T','CT'].map((side,j)=>({round_number:j+1,side,start_tick:100+j*1000,end_tick:900+j*1000,kills:i+j+1,deaths:j,assists:1,damage:50+i*20+j*10,headshot_kills:1,kast:true,opening_kill:j===0,opening_death:false,survived:j===0,traded:false,won:j===0,positions:[],events:[{type:'damage',weapon:'ak47',damage:50+i*20+j*10}],analysis:{aim:{firearm_shots:3,shot_observations:[]},level3:{mechanics:{targeting:{observations:[{weapon:'ak47',first_shot_yaw_error_degrees:i+j,trace:[{tick:200}]}]},stopping:{observations:[{weapon:'ak47',eligible:true,success:j===0}]},spray:{observations:[{weapon:'ak47',shots:3,hit_shots:1,trace:[{shot_index:1,hit:true,damage:30}]}]},weapon_breakdown:[{weapon:'ak47',bursts:1,shots:3,hit_shots:1}]}}}}));
    const players=[{steamid:owner,name:'Owner',is_self:true,relation:'self',rounds:rounds.map(round=>({...round,by_weapon:{ak47:{kills:round.kills,headshot_kills:1,damage:round.damage,shots:3}},shots:3,trade_kills:0,utility_damage:0,flash_enemy_seconds:0}))},{steamid:friend,name:'Friend',relation:'teammate',rounds:rounds.map(round=>({...round,relation:'teammate',kills:round.kills+1,damage:round.damage+15,by_weapon:{ak47:{kills:round.kills+1,headshot_kills:1,damage:round.damage+15,shots:4}},shots:4,trade_kills:0,utility_damage:0,flash_enemy_seconds:0}))}];
    return {match_id:String(i+1).repeat(24),map_name:i===1?'de_anubis':'de_inferno',match_started_at:`2026-10-${String(10+i).padStart(2,'0')}T12:00:00Z`,match_time_verified:true,analysis_version:'2.6',player:{steamid:owner},summary:{kills:rounds.reduce((n,r)=>n+r.kills,0)},rounds,players,analysis:{level2:{},level3:{}}};
  });
  if(withAim)for(const match of matches)for(const round of match.rounds)round.analysis.level3.mechanics.aim_playback={windows:[{burst_id:`r${round.round_number}:b${round.start_tick}`,tick:round.start_tick+100,start_tick:round.start_tick,finish_tick:round.end_tick,points:[],targets:[],shot_markers:[],metrics:{}}]};
  const full={schema_version:'1.0',generated_at:'2026-10-18T05:00:00Z',profile:{steamid64:owner},matches};
  const refs=[],statisticsRefs=[],statistics=new Map(),details=new Map();
  for(const match of matches){const bytes=Buffer.from(JSON.stringify(match)),ref={schema_version:'1.0',match_id:match.match_id,content_sha256:digest(bytes),decoded_bytes:bytes.length,path:`reports/dashboard.matches/${match.match_id}.json`,source_revision:revision};refs.push(ref);details.set(match.match_id,bytes);const stat=Buffer.from(JSON.stringify(projectMatch(match,ref))),statRef={...ref,path:`reports/dashboard.statistics/${match.match_id}.json`,content_sha256:digest(stat),decoded_bytes:stat.length};statisticsRefs.push(statRef);statistics.set(match.match_id,stat);}
  return {full,index:projectSnapshot(full,refs,{sourceRevision:revision,statisticsRefs}),statistics,details};
}
function runtime(){
  const nodes=new Map(),noop=()=>{},node=id=>{if(!nodes.has(id))nodes.set(id,{id,textContent:'',innerHTML:'',value:'',hidden:false,dataset:{},children:[],classList:{toggle:noop,add:noop,remove:noop},setAttribute:noop,removeAttribute:noop,addEventListener:noop,removeEventListener:noop,contains:()=>true,querySelector:()=>null,querySelectorAll:()=>[],remove:noop,prepend(child){this.children.unshift(child);},appendChild(child){this.children.push(child);},focus:noop});return nodes.get(id);};
  const views=['overview','matches','mechanics','replay','sources','players','coach'].map(view=>node('view-'+view));
  const document={querySelector:selector=>selector.startsWith('#')?node(selector.slice(1)):null,querySelectorAll:selector=>selector==='.view-section'?views:[],getElementById:node,createElement:()=>node('generated-'+nodes.size),activeElement:null};
  let fetcher=()=>assert.fail('Unexpected network call'),coachCallbacks,sessionCount=0;const surfaces=[],runCalls=[];
  const context=vm.createContext({locale,t,document,window:{},nativeClipKey,nativeArtifactMatches,mountPlayers,createCoachSession:options=>{sessionCount++;return {setSource:noop,run:value=>runCalls.push(value)};},mountCoachSurface:(container,options)=>{surfaces.push(options);return {update:noop,destroy:noop};},mountCoach:(container,options)=>{coachCallbacks=options;return {update:noop};},mountSync:noop,syncResult,Intl,Date,Number,String,Boolean,Math,Set,Map,WeakMap,JSON,Object,Array,Infinity,Blob,Response,TextDecoder,TextEncoder,DecompressionStream,AbortController,DOMException,atob,Uint8Array,structuredClone,setTimeout,clearTimeout,clearInterval,cancelAnimationFrame:noop,requestAnimationFrame:noop,performance,location:{hash:''},crypto:webcrypto,URLSearchParams,fetch:(...args)=>fetcher(...args)});
  vm.runInContext(source+`\nglobalThis.ui={state,statisticsCache,fetchMatchStatistics,statisticsScopeMatches,statisticsReady,statisticsOverlay,requestStatistics,statisticsState,cancelStatistics,currentScope,labContext,reassembleSnapshot,render,normalizeData,raw:()=>rawDashboardSnapshot,error:()=>statisticsError,request:()=>statisticsRequest,retry(){statisticsError=null;render();},install(snapshot){cancelStatistics();cancelMatchDetail();statisticsCache.clear();statisticsError=null;rawDashboardSnapshot=snapshot;state.data=normalizeData(snapshot);state.view='players';state.map=state.side='all';state.since='';state.selectedId=state.data.matches[0]?.match_id;state.roundNumber=null;state.labScope='all';state.labTab='weapons';state.labWeapon='all';}};`,context);
  vm.runInContext('Object.assign(ui,{coachSource,renderCoachView,renderCoachSurface,runCoachSection,analysisContext,coachAction,selectedAimWindow,setPlayers:value=>{playersSelection=value;},pendingCoachEvidence:()=>coachEvidenceTarget});',context);
  return {ui:context.ui,node,coach:()=>coachCallbacks,surfaces,runCalls,sessions:()=>sessionCount,setFetch:value=>{fetcher=value;}};
}
async function until(predicate){for(let i=0;i<300;i++){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,2));}assert.fail('UI operation did not settle');}
test('coach source forwards the delivered content hash even when revision and timestamp are unchanged',()=>{
  const set=fixture(1),r=runtime(),stamp={source_revision:'a'.repeat(40),content_sha256:'b'.repeat(64)};set.index.delivery=stamp;r.ui.install(set.index);assert.equal(r.ui.coachSource().content_sha256,stamp.content_sha256);set.index.delivery={...stamp,content_sha256:'c'.repeat(64)};r.ui.install(set.index);assert.equal(r.ui.coachSource().source_revision,stamp.source_revision);assert.equal(r.ui.coachSource().content_sha256,'c'.repeat(64));
});
const route=(set,calls=[])=>(url,options)=>{const u=new URL(url,'https://isolated.test');assert.equal(options.credentials,'same-origin');assert.equal(options.cache,'no-store');const id=u.searchParams.get('match_id'),match=set.index.matches.find(row=>row.match_id===id);calls.push([u.pathname,id]);const statistics=u.pathname==='/api/statistics';assert.equal(u.searchParams.get('sha256'),(statistics?match.statistics_ref:match.detail_ref).content_sha256);return Promise.resolve(new Response((statistics?set.statistics:set.details).get(id)));};

test('statistics hydrate a complete filtered cohort atomically with at most two concurrent requests',async()=>{
  const set=fixture(),r=runtime(),pending=[],calls=[];let active=0,max=0;
  r.setFetch((url,options)=>{active++;max=Math.max(max,active);calls.push(url);return new Promise(resolve=>pending.push(()=>{active--;resolve(route(set)(url,options));}));});
  r.ui.install(set.index);const before=JSON.stringify(set.index);r.ui.render();assert.match(r.node('view-players').innerHTML,/Loading match statistics/);assert.doesNotMatch(r.node('view-players').innerHTML,/全员比分板/);assert.equal(calls.length,2);
  pending.shift()();await until(()=>calls.length===3);assert.equal(r.ui.statisticsCache.size,0,'A partially fetched cohort cannot become visible');assert.equal(max,2);
  for(const finish of pending.splice(0))finish();await until(()=>!r.ui.request());assert.equal(r.ui.statisticsCache.size,3);assert.equal(r.ui.statisticsReady(),true);assert.match(r.node('view-players').innerHTML,/全员比分板/);assert.equal(JSON.stringify(set.index),before);assert.equal(r.ui.raw(),set.index);
  for(const map of ['all','de_inferno','de_anubis'])for(const side of ['all','T','CT'])for(const tab of ['match','directory','compare']){
    const scope={map,side,tab},hydrated={...r.ui.state.data,matches:r.ui.state.data.matches.map(r.ui.statisticsOverlay)},baseline=r.ui.normalizeData(set.full);
    assert.equal(renderPlayers(hydrated,scope),renderPlayers(baseline,scope));assert.equal(digest(metricJSON(getPlayersViewModel(hydrated,scope))),digest(metricJSON(getPlayersViewModel(baseline,scope))));
  }
  const hydratedMechanics=plain(r.ui.labContext(r.ui.currentScope()).mechanics);r.ui.install(set.full);const fullMechanics=plain(r.ui.labContext(r.ui.currentScope()).mechanics);assert.equal(digest(metricJSON(hydratedMechanics)),digest(metricJSON(fullMechanics)));
});

test('failed statistics keep the whole cohort unavailable until an explicit retry succeeds',async()=>{
  const set=fixture(2),r=runtime();let fail=true,calls=0;
  r.setFetch((url,options)=>{calls++;return fail&&url.includes(set.index.matches[0].match_id)?Promise.resolve(new Response('{}',{status:503})):route(set)(url,options);});
  r.ui.install(set.index);r.ui.render();await until(()=>!r.ui.request());assert.equal(r.ui.statisticsCache.size,0);assert.equal(r.ui.statisticsReady(),false);assert.match(r.node('view-players').innerHTML,/data-retry-statistics/);assert.doesNotMatch(r.node('view-players').innerHTML,/全员比分板/);
  const count=calls;r.ui.render();assert.equal(calls,count,'A failed request cannot loop');fail=false;r.ui.retry();await until(()=>!r.ui.request());assert.equal(r.ui.statisticsReady(),true);assert.equal(r.ui.error(),null);
});

test('filter changes cancel obsolete work, evict out-of-scope statistics and ignore late old responses',async()=>{
  const set=fixture(),r=runtime(),old=[];
  r.ui.install(set.index);r.setFetch((url,options)=>new Promise(resolve=>old.push(()=>resolve(route(set)(url,options)))));r.ui.render();assert.equal(old.length,2);
  r.ui.state.map='de_anubis';r.setFetch(route(set));r.ui.render();await until(()=>!r.ui.request());assert.equal(r.ui.statisticsCache.size,1);assert.equal(r.ui.statisticsReady(),true);
  for(const finish of old)finish();await new Promise(resolve=>setTimeout(resolve,5));assert.equal(r.ui.statisticsCache.size,1);assert.equal(r.ui.error(),null);
  const selected=r.ui.statisticsOverlay(r.ui.state.data.matches.find(match=>match.map_name==='de_anubis'));assert.ok(selected.players[0].rounds.length);
  r.ui.state.map='de_inferno';r.ui.render();await until(()=>!r.ui.request());assert.equal(r.ui.statisticsCache.size,2);assert.equal(r.ui.statisticsCache.has(`${selected.match_id}:${selected.statistics_ref.content_sha256}`),false);
});

test('a replacement snapshot blocks stale completions even when match IDs are unchanged',async()=>{
  const previous=fixture(1),next=fixture(1,'f'.repeat(64)),r=runtime();let finish;
  r.ui.install(previous.index);r.setFetch((url,options)=>new Promise(resolve=>{finish=()=>resolve(route(previous)(url,options));}));r.ui.render();
  r.ui.install(next.index);r.setFetch(route(next));r.ui.render();finish();await until(()=>!r.ui.request());await new Promise(resolve=>setTimeout(resolve,5));assert.equal(r.ui.statisticsCache.size,1);assert.equal(r.ui.statisticsOverlay(r.ui.state.data.matches[0]).detail_ref.source_revision,'f'.repeat(64));assert.equal(r.ui.error(),null);
});

test('statistics readers reject corrupt, oversized, foreign and mismatched detail payloads',async()=>{
  const set=fixture(1),r=runtime();r.ui.install(set.index);const match=set.index.matches[0],raw=set.statistics.get(match.match_id),signal=new AbortController().signal;
  r.setFetch(()=>Promise.resolve(new Response(raw.subarray(1))));await assert.rejects(r.ui.fetchMatchStatistics(match,signal),/statistics data is incomplete/);
  const bad=Buffer.from(raw);bad[5]^=1;r.setFetch(()=>Promise.resolve(new Response(bad)));await assert.rejects(r.ui.fetchMatchStatistics(match,signal),/Statistics verification failed/);
  await assert.rejects(r.ui.fetchMatchStatistics({...match,statistics_ref:{...match.statistics_ref,decoded_bytes:16*1024*1024+1}},signal),/statistics index is invalid/);
  let cancelled=false;r.setFetch(()=>Promise.resolve(new Response(new ReadableStream({pull(controller){controller.enqueue(new Uint8Array(raw.length+1));},cancel(){cancelled=true;}}))));await assert.rejects(r.ui.fetchMatchStatistics(match,signal),/statistics data exceeds the read limit/);assert.equal(cancelled,true);
  for(const mutate of [value=>value.player.steamid='another-owner',value=>value.detail_ref.content_sha256='0'.repeat(64),value=>value.statistics_ref={},value=>value.match_id='another-match']){
    const value=JSON.parse(raw);mutate(value);const bytes=Buffer.from(JSON.stringify(value)),ref={...match.statistics_ref,decoded_bytes:bytes.length,content_sha256:digest(bytes)};r.setFetch(()=>Promise.resolve(new Response(bytes)));await assert.rejects(r.ui.fetchMatchStatistics({...match,statistics_ref:ref},signal),/statistics format is invalid/);
  }
});

test('complete JSON export still restores canonical full matches from the unchanged compact index',async()=>{
  const set=fixture(),r=runtime(),calls=[];r.ui.install(set.index);r.setFetch(route(set,calls));r.ui.render();await until(()=>!r.ui.request());
  const full=await r.ui.reassembleSnapshot(r.ui.raw(),new AbortController().signal);assert.deepEqual(plain(full),set.full);assert.equal(calls.filter(([pathname])=>pathname==='/api/match').length,3);assert.ok(r.ui.raw().matches.every(match=>match.statistics_ref));assert.ok(full.matches.every(match=>!match.statistics_ref&&!match.detail_ref));
});

test('coach native citations retain the exact clip through asynchronous statistics and detail loads',async()=>{
  const set=fixture(2,'e'.repeat(64),true),r=runtime(),pending=[],calls=[];r.ui.install(set.index);r.ui.state.view='coach';r.ui.state.map='de_inferno';r.ui.state.side='T';r.ui.renderCoachView();
  r.setFetch((url,options)=>{calls.push(url);if(url.startsWith('/api/statistics'))return new Promise(resolve=>pending.push(()=>resolve(route(set)(url,options))));return route(set)(url,options);});
  const matchId=set.index.matches[1].match_id,clip='r2:b1100';
  r.coach().onAction({kind:'request_render'},{id:`match:${matchId}:r2:aim:${clip}`,resource:'aim',match_id:matchId,round_number:2,query:{resource:'aim',match_id:matchId,round_number:2}});
  assert.equal(r.ui.state.view,'mechanics');assert.equal(r.ui.state.map,'all');assert.equal(r.ui.state.side,'all');assert.ok(r.ui.pendingCoachEvidence());
  for(const finish of pending.splice(0))finish();await until(()=>!r.ui.request()&&!r.ui.pendingCoachEvidence());
  assert.equal(r.ui.selectedAimWindow().burst_id,clip);assert.equal(r.ui.selectedAimWindow().match_id,matchId);assert.equal(r.ui.state.roundNumber,2);
  assert.ok(calls.every(url=>url.startsWith('/api/statistics')||url.startsWith('/api/match')),'Navigation never dispatches a render job or synchronization');
});

test('coach round citations clear a side filter that excludes the explicitly selected round',async()=>{
  const set=fixture(1),r=runtime();r.ui.install(set.index);r.ui.state.view='coach';r.ui.state.side='T';r.ui.renderCoachView();r.setFetch(route(set));
  const matchId=set.index.matches[0].match_id;r.coach().onEvidence({resource:'round',match_id:matchId,round_number:2});
  assert.equal(r.ui.state.side,'all');assert.equal(r.ui.state.roundNumber,2);assert.equal(r.ui.state.view,'matches');
});

test('all page surfaces share one Agent session and navigation never initiates paid analysis',()=>{
  const set=fixture(1),r=runtime();r.ui.install(set.full);
  for(const view of ['overview','matches','mechanics','replay','players','sources']){r.ui.state.view=view;r.ui.render();const surface=r.surfaces.at(-1);assert.equal(surface.view,view);assert.equal(surface.getContext().view,view);}
  r.ui.state.view='coach';r.ui.renderCoachView();assert.equal(r.sessions(),1);assert.ok(r.surfaces.every(surface=>surface.session===r.coach().session));assert.equal(r.runCalls.length,0);
});
test('manual section requests carry precise page, filter, player, round and source context',()=>{
  const set=fixture(1,'e'.repeat(64),true),r=runtime();r.ui.install(set.full);r.ui.state.map='de_inferno';r.ui.state.side='CT';r.ui.state.since='2026-10-10';
  r.ui.state.view='overview';let context=r.ui.analysisContext();assert.equal(context.match_id,null);assert.equal(context.round_number,null);assert.equal(context.source.generated_at,set.full.generated_at);
  r.ui.state.view='matches';r.ui.state.roundNumber=2;r.ui.runCoachSection('逐回合伤害');let request=r.runCalls.at(-1);assert.equal(request.mode,'match_review');assert.equal(request.context.component,'逐回合伤害');assert.equal(request.context.round_number,2);assert.equal(request.context.match_id,set.full.matches[0].match_id);assert.deepEqual(plain(request.context.filters),{map:'de_inferno',side:'CT',since:'2026-10-10'});
  r.ui.state.view='mechanics';r.ui.state.labTab='playback';r.ui.runCoachSection('定位轨迹回放');request=r.runCalls.at(-1);assert.equal(request.mode,'aim_lab');assert.equal(request.context.section,'playback');assert.equal(request.context.aim.clip_id,'r2:b1100');
  r.ui.state.view='replay';r.ui.state.radarTick=1234;context=r.ui.analysisContext();assert.equal(context.replay.tick,1234);assert.equal(context.round_number,2);
  r.ui.state.view='players';r.ui.setPlayers({tab:'directory',steamid:friend,compareIds:[owner,friend]});r.ui.runCoachSection('共同对局趋势');request=r.runCalls.at(-1);assert.equal(request.mode,'teamwork');assert.equal(request.context.player_id,friend);assert.equal(request.context.match_id,null);assert.deepEqual(plain(request.context.players.compare_ids),[owner,friend]);
  r.ui.state.view='sources';context=r.ui.analysisContext();assert.equal(context.match_id,null);assert.equal(context.section,'sources');const before=r.runCalls.length;r.ui.runCoachSection('x'.repeat(121));assert.equal(r.runCalls.length,before);
});
test('declarative Agent navigation accepts only supported views and current match identities',()=>{
  const set=fixture(1),r=runtime();r.ui.install(set.full);r.ui.state.view='matches';const id=r.ui.state.selectedId;
  for(const [action,target] of [[{kind:'execute_js'},{view:'matches',match_id:id}],[{kind:'focus_data'},{view:'https://evil.test',match_id:id}],[{kind:'focus_data'},{view:'replay',match_id:'f'.repeat(24)}]])r.ui.coachAction(action,target);
  assert.equal(r.ui.state.view,'matches');assert.equal(r.ui.state.selectedId,id);
  r.ui.coachAction({kind:'open_round'},{match_id:id,round_number:2});assert.equal(r.ui.state.roundNumber,2);
});

test('a pending cited clip cannot replace a later user selection after asynchronous data hydration',async()=>{
  const set=fixture(2,'e'.repeat(64),true),r=runtime(),pending=[];r.ui.install(set.index);r.ui.state.view='coach';r.ui.renderCoachView();
  r.setFetch((url,options)=>url.startsWith('/api/statistics')?new Promise(resolve=>pending.push(()=>resolve(route(set)(url,options)))):route(set)(url,options));
  const first=set.index.matches[0].match_id,next=set.index.matches[1].match_id;r.coach().onAction({kind:'request_render'},{id:`match:${first}:r2:aim:r2:b1100`,resource:'aim',match_id:first,round_number:2,query:{resource:'aim',match_id:first,round_number:2,clip_id:'r2:b1100'}});
  assert.ok(r.ui.pendingCoachEvidence());r.ui.state.view='overview';r.ui.state.selectedId=next;r.ui.render();for(const finish of pending.splice(0))finish();await until(()=>!r.ui.request());assert.equal(r.ui.pendingCoachEvidence(),null);assert.equal(r.ui.state.view,'overview');assert.equal(r.ui.state.selectedId,next);
});


test('page Agent mounts in one side host and remembers explicit expansion across page navigation',()=>{
  const set=fixture(1),r=runtime();r.ui.install(set.full);r.ui.state.view='overview';r.ui.renderCoachSurface();
  assert.equal(r.surfaces.at(-1).expanded,false);const host=r.node('view-overview').children.at(-1);assert.equal(host.className,'coach-drawer-host');assert.equal(r.node('view-overview').children.length,1);
  r.surfaces.at(-1).onExpandedChange(true);r.ui.state.view='matches';r.ui.renderCoachSurface();assert.equal(r.surfaces.at(-1).expanded,true);r.surfaces.at(-1).onExpandedChange(false);r.ui.state.view='replay';r.ui.renderCoachSurface();assert.equal(r.surfaces.at(-1).expanded,false);
  r.ui.runCoachSection('射击时间线');assert.equal(r.surfaces.at(-1).expanded,true);assert.equal(r.runCalls.length,1);assert.equal(r.sessions(),1);
});

test('workspace renders identical overview, side, date and map filters without fetching any shards',()=>{
  const set=fixture(),reference=runtime(),r=runtime(),calls=[];
  set.index.player_directory={private:true};
  const thin=plain(workspaceIndex(set.index));
  assert.equal(thin.player_directory,undefined);
  assert.equal(workspaceIndex(set.full),set.full);
  reference.ui.install(set.full);r.ui.install(thin);r.setFetch(route(set,calls));
  for(const side of ['all','T','CT'])for(const map of ['all','de_inferno','de_anubis'])for(const since of ['','2026-10-11']){
    for(const view of [reference,r]){
      Object.assign(view.ui.state,{view:'overview',side,map,since});view.ui.render();
    }
    assert.deepEqual(plain(r.ui.currentScope().stats),plain(reference.ui.currentScope().stats));
    assert.equal(r.node('view-overview').innerHTML,reference.node('view-overview').innerHTML);
  }
  r.ui.state.view='sources';r.ui.render();
  assert.match(r.node('view-sources').innerHTML,/data-show-coverage/);
  assert.deepEqual(calls,[]);
});

test('workspace single-match lab reads just the focused statistics, export pins the complete index',async()=>{
  const set=fixture(),r=runtime(),calls=[];
  const thin=plain(workspaceIndex(set.index));
  r.ui.install(thin);r.setFetch(route(set,calls));
  Object.assign(r.ui.state,{view:'mechanics',labScope:'match',selectedId:set.index.matches[1].match_id});
  r.ui.render();await until(()=>!r.ui.request());
  assert.deepEqual(calls,[['/api/statistics',set.index.matches[1].match_id]]);
  r.setFetch((url,opts)=>url==='/api/dashboard'?Response.json(set.index):route(set)(url,opts));
  const result=await r.ui.reassembleSnapshot(thin,new AbortController().signal);
  assert.deepEqual(plain(result),set.full);
  r.setFetch(()=>Response.json(fixture(1,'b'.repeat(64)).index));
  await assert.rejects(r.ui.reassembleSnapshot(thin,new AbortController().signal),/版本/);
});
