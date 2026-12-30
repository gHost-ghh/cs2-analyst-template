import {locale,mountLocale,t} from './locale.js';
import {mountPlayers} from './players.js';
import {mountCoach,createCoachSession,mountCoachSurface} from './coach.js';
import {mountSync,syncResult} from './sync.js';
import {mountNativeRender,nativeClipKey,nativeArtifactMatches} from './native-render.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const format = (value, digits = 0) => number(value) === null ? '—' : value.toLocaleString(locale, {minimumFractionDigits: digits, maximumFractionDigits: digits});
const percent = (value, digits = 1) => number(value) === null ? '—' : `${format(value, digits)}%`;
const ratio = (a, b, scale = 1) => number(a) !== null && number(b) !== null && b > 0 ? a / b * scale : null;
const sum = (rows, key) => rows.reduce((total, row) => total + (number(row[key]) ?? 0), 0);
const median = rows => { const values = rows.filter(value => number(value) !== null).sort((a,b) => a-b); const mid = Math.floor(values.length / 2); return values.length ? values.length % 2 ? values[mid] : (values[mid-1]+values[mid])/2 : null; };
const mapName = value => ({de_ancient:'Ancient',de_dust2:'Dust II',de_mirage:'Mirage',de_inferno:'Inferno',de_nuke:'Nuke',de_anubis:'Anubis',de_vertigo:'Vertigo',de_train:'Train',de_overpass:'Overpass'}[value] || String(value || (state.view==='overview'?t('Unknown map','未知地图'):'未知地图')).replace(/^de_/,'').replace(/^./,c=>c.toUpperCase()));
const mapInitial = map => map === 'de_dust2' ? 'D2' : mapName(map).slice(0,2).toUpperCase();
const mapClass = map => map === 'de_dust2' ? 'dust' : '';
const dateFormatter = new Intl.DateTimeFormat(locale,{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const fullDateFormatter = new Intl.DateTimeFormat(locale,{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
function date(value, full = false) { const unavailable=t('Date unavailable','日期未提供'); if(!value) return unavailable; const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? unavailable : (full ? fullDateFormatter : dateFormatter).format(parsed); }
function dayKey(value) { if(!value) return null; const parsed = new Date(value); if(Number.isNaN(parsed.getTime())) return null; const parts = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(parsed); const get = key=>parts.find(p=>p.type===key)?.value; return `${get('year')}-${get('month')}-${get('day')}`; }
const seconds = value => number(value) === null ? '—' : `${format(value,1)}s`;
const stamp = value => number(value) === null ? '—' : `${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,'0')}`;
const tag = (label, tone = 'muted') => `<span class="tag ${tone}">${esc(label)}</span>`;
const pathGet = (object, path) => path.split('.').reduce((value,key)=>value?.[key],object);
const firstNumber = (...values) => values.find(value => number(value) !== null) ?? null;

const weaponNames = {ak47:'AK-47',m4a1:'M4A4',m4a1_silencer:'M4A1-S',awp:'AWP',ssg08:'SSG 08',deagle:'Desert Eagle',glock:'Glock-18',usp_silencer:'USP-S',hkp2000:'P2000',p250:'P250',tec9:'Tec-9',fiveseven:'Five-SeveN',galilar:'Galil AR',famas:'FAMAS',sg556:'SG 553',aug:'AUG',mp7:'MP7',mp9:'MP9',mac10:'MAC-10',ump45:'UMP-45',p90:'P90',negev:'Negev',hegrenade:'高爆手雷',inferno:'燃烧伤害',molotov:'燃烧瓶',incgrenade:'燃烧弹',smokegrenade:'烟雾弹',flashbang:'闪光弹',knife:'匕首'};
const weaponName = value => weaponNames[value] || value || '未知武器';
const utilityWeapons = new Set(['hegrenade','inferno','molotov','incgrenade','smokegrenade','flashbang']);
const titles = {
  overview:[t('Performance overview','表现总览'),t('Match performance and round contributions','对局表现与回合贡献'),'PERFORMANCE OVERVIEW'],
  mechanics:[t('Aim lab','瞄准实验室'),t('Target alignment, shot timing and bursts','目标关联、开枪时机与连续射击'),'AIM & MECHANICS'],
  replay:[t('Tactical replay','战术回放'),t('Team radar and engagement timeline','全员雷达与交战时间线'),'TACTICAL REPLAY'],
  matches:[t('Match archive','对局档案'),t('Rounds, engagements and equipment','回合、交战与装备记录'),'MATCH EXPLORER'],
  players:[t('Player analysis','玩家档案'),t('Player stats, shared matches and teammate comparisons','全员当局数据、共同对局与队友对比'),'PLAYER INTELLIGENCE'],
  coach:[t('Coach','教练分析'),t('Match evidence and training goals','基于比赛数据的技术诊断与训练目标'),'COACH INTELLIGENCE'],
  sources:[t('Data center','数据中心'),t('Sync status and metric definitions','同步状态与统计方法'),'DATA CENTER'],
};
const radarMaps={"ar_baggage":{"x":-1316.0,"y":1288.0,"scale":2.539062,"splitZ":-5.0},"ar_shoots":{"x":-1368.0,"y":1952.0,"scale":2.6875},"ar_shoots_night":{"x":-1368.0,"y":1952.0,"scale":2.6875},"cs_italy":{"x":-2647.0,"y":2592.0,"scale":4.6},"cs_office":{"x":-1838.0,"y":1858.0,"scale":4.1},"de_ancient":{"x":-2953.0,"y":2164.0,"scale":5.0},"de_ancient_night":{"x":-2953.0,"y":2164.0,"scale":5.0},"de_anubis":{"x":-2796.0,"y":3328.0,"scale":5.22},"de_cache":{"x":-2000.0,"y":3250.0,"scale":5.5},"de_dust2":{"x":-2476.0,"y":3239.0,"scale":4.4},"de_inferno":{"x":-2087.0,"y":3870.0,"scale":4.9},"de_mirage":{"x":-3230.0,"y":1713.0,"scale":5.0},"de_nuke":{"x":-3453.0,"y":2887.0,"scale":7.0,"splitZ":-495.0},"de_overpass":{"x":-4831.0,"y":1781.0,"scale":5.2},"de_train":{"x":-2308.0,"y":2078.0,"scale":4.082077,"splitZ":-50.0},"de_vertigo":{"x":-3168.0,"y":1762.0,"scale":4.0,"splitZ":11700.0}};
const state = {data:null, view:'overview', map:'all', side:'all', since:'', selectedId:null, roundNumber:null, positionIndex:0, spatialMode:'replay', playbackSpeed:1, selectedKillId:null, crosshairIndex:0, playing:false, timer:null, refreshing:false,labTab:'playback',labScope:'all',labWeapon:'all',targetIndex:0,stopIndex:0,sprayIndex:0,trendMetric:'adr',aimIndex:0,aimPoint:0,aimSpeed:.5,aimPlaying:false,aimTimer:null,aimOutcome:'all',aimReference:'auto',aimView:'angles',radarTick:null,radarPlayer:null,selectedShotId:null,selectedEffectId:null,effectLayers:{directions:true,shots:true,health:true,names:true,flights:true,smoke:true,fire:true,flash:true,he:true,bomb:true}};
const replayCache=new Map(),replayErrors=new WeakMap(),replayBounds=new WeakMap();
const replayShotCache=new Map(),replayShotErrors=new WeakMap(),aimTrajectoryCache=new Map(),aimTrajectoryErrors=new WeakMap();
let replayDecode=null,replayShotDecode=null,aimTrajectoryDecode=null;
const aimViewChoices=new Map(),aimNativeAvailability=new Map(),aimNativeRequests=new Map();
const MAX_REPLAY_BYTES=8*1024*1024,MAX_REPLAY_FRAMES=40000,MAX_FRAME_PLAYERS=32;
let fetchController = null;
let playersController = null, playersSelection = {};
let coachSurfaceExpanded=false;
let coachController=null,coachSession=null,coachSurfaceController=null,coachSurfaceHost=null,coachSectionFocus=null,coachContext=null,coachEvidenceTarget=null,coachReplayTarget=null,syncController=null,nativeController=null,nativeKey=null;
let syncProgressView=null;
const matchDetailCache=new Map(),matchDetailErrors=new Map(),normalizedDetailMatches=new WeakMap();
const MAX_MATCH_BYTES=16*1024*1024;
let rawDashboardSnapshot=null,matchDetailRequest=null,exportController=null;
const statisticsCache=new Map(),normalizedStatistics=new WeakMap();
let statisticsRequest=null,statisticsError=null;
function indexedMatch(id){return state.data?.matches?.find(match=>match.match_id===id)||null;}
function detailKey(ref){return ref?`${ref.match_id}:${ref.content_sha256}`:null;}
function cachedMatchDetail(match){const key=detailKey(match?.detail_ref);if(!key||!matchDetailCache.has(key))return null;const full=matchDetailCache.get(key);matchDetailCache.delete(key);matchDetailCache.set(key,full);return full;}
function needsMatchDetail(id){const match=indexedMatch(id);return Boolean(match?.detail_ref&&!cachedMatchDetail(match));}
function statisticsOverlay(match){const value=statisticsCache.get(detailKey(match.statistics_ref));if(!value)return match;let normalized=normalizedStatistics.get(value);if(!normalized){normalized=normalizeMatch(value);normalizedStatistics.set(value,normalized);}return {...normalized,detail_ref:match.detail_ref,statistics_ref:match.statistics_ref};}
function matchOverlay(match){match=statisticsOverlay(match);const full=cachedMatchDetail(match);if(!full)return match;let normalized=normalizedDetailMatches.get(full);if(!normalized){normalized=normalizeMatch(full);normalizedDetailMatches.set(full,normalized);}return {...normalized,detail_ref:match.detail_ref,statistics_ref:match.statistics_ref};}
function statisticsScopeMatches(){
  const cohort=(state.data?.matches||[]).filter(match=>state.view==='sources'||(state.map==='all'||match.map_name===state.map)&&(!state.since||match.match_time_verified===true&&dayKey(match.match_started_at)>=state.since)&&(match.rounds||[]).some(round=>state.side==='all'||round.side===state.side));
  if(state.view==='mechanics'&&state.labScope==='match'&&cohort.length)
    return [cohort.find(m=>m.match_id===state.selectedId)||cohort[0]];
  return cohort;
}
function statisticsScopeKey(matches){return matches.filter(match=>match.statistics_ref).map(match=>detailKey(match.statistics_ref)).join('|');}
function statisticsReady(matches=statisticsScopeMatches()){return matches.every(match=>!match.statistics_ref||statisticsCache.has(detailKey(match.statistics_ref)));}
function cancelStatistics(){if(statisticsRequest){statisticsRequest.controller.abort();statisticsRequest=null;}}
function sameStatisticsDetail(a,b){return ['schema_version','match_id','content_sha256','decoded_bytes','path','source_revision'].every(key=>a?.[key]===b?.[key]);}
async function fetchMatchStatistics(match,signal){
  const ref=match.statistics_ref,detail=match.detail_ref,revision=rawDashboardSnapshot?._cs2_storage?.source_revision;
  if(!ref)return match;if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  if(ref.schema_version!=='1.0'||ref.match_id!==match.match_id||!/^[a-f0-9]{24}$/.test(ref.match_id||'')||!/^[a-f0-9]{64}$/.test(ref.content_sha256||'')||!Number.isSafeInteger(ref.decoded_bytes)||ref.decoded_bytes<2||ref.decoded_bytes>MAX_MATCH_BYTES||ref.path!==`reports/dashboard.statistics/${ref.match_id}.json`||!/^[a-f0-9]{40,64}$/.test(ref.source_revision||'')||ref.source_revision!==detail?.source_revision||revision&&ref.source_revision!==revision)throw Error(t('The statistics index is invalid. Refresh the page to retry.','比赛统计索引无效，请刷新数据'));
  const response=await fetch(`/api/statistics?${new URLSearchParams({match_id:ref.match_id,sha256:ref.content_sha256})}`,{headers:{Accept:'application/json'},credentials:'same-origin',cache:'no-store',signal});
  if(!response.ok)throw Error(response.status===401||response.status===403?t('Sign in to view match statistics.','请先登录以读取比赛统计'):response.status===409?t('Match data has changed. Refresh the page to continue.','比赛版本已更新，请刷新数据'):t(`Could not load match statistics (HTTP ${response.status}).`,`读取比赛统计失败（${response.status}）`));
  const reader=response.body?.getReader();if(!reader)throw Error(t('Could not read match statistics.','无法读取比赛统计'));const chunks=[];let length=0;
  try{while(true){if(signal?.aborted)throw new DOMException('Cancelled','AbortError');const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>ref.decoded_bytes||length>MAX_MATCH_BYTES)throw Error(t('The statistics data exceeds the read limit.','比赛统计超过读取上限'));chunks.push(value);}}catch(error){await reader.cancel().catch(()=>{});throw error;}finally{reader.releaseLock();}
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');if(length!==ref.decoded_bytes)throw Error(t('The statistics data is incomplete.','比赛统计长度不完整'));const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),value=>value.toString(16).padStart(2,'0')).join('');if(hash!==ref.content_sha256)throw Error(t('Statistics verification failed. Try again.','比赛统计校验失败，请重试'));if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),owner=rawDashboardSnapshot?.profile?.steamid64;
  if(value?.match_id!==ref.match_id||!Array.isArray(value.rounds)||value.rounds.length>100||!sameStatisticsDetail(value.detail_ref,detail)||value.player?.steamid&&value.player.steamid!==owner||value.statistics_ref!=null||value._cs2_storage!=null)throw Error(t('The statistics format is invalid.','比赛统计格式无效'));
  return value;
}
async function fetchStatisticsWithTimeout(match,signal){
  const controller=new AbortController(),abort=()=>controller.abort();signal.addEventListener('abort',abort,{once:true});if(signal.aborted)controller.abort();let timedOut=false;
  const timeout=setTimeout(()=>{timedOut=true;controller.abort();},30000);
  try{return await fetchMatchStatistics(match,controller.signal);}catch(error){if(timedOut)throw Error(t('Loading match statistics timed out.','读取比赛统计超时'));throw error;}finally{clearTimeout(timeout);signal.removeEventListener('abort',abort);}
}
function requestStatistics(matches=statisticsScopeMatches()){
  const wanted=new Set(matches.map(match=>detailKey(match.statistics_ref)).filter(Boolean));for(const key of statisticsCache.keys())if(!wanted.has(key))statisticsCache.delete(key);
  const key=statisticsScopeKey(matches);if(statisticsRequest?.key!==key)cancelStatistics();if(statisticsError?.key!==key)statisticsError=null;
  if(statisticsReady(matches)||statisticsRequest||statisticsError)return;
  const snapshot=rawDashboardSnapshot,request={key,controller:new AbortController(),total:matches.filter(match=>match.statistics_ref).length,completed:0};statisticsRequest=request;
  const staged=new Map(),pending=matches.filter(match=>match.statistics_ref&&!statisticsCache.has(detailKey(match.statistics_ref)));let cursor=0;
  request.completed=request.total-pending.length;
  const worker=async()=>{while(cursor<pending.length){if(request.controller.signal.aborted)throw new DOMException('Cancelled','AbortError');const match=pending[cursor++],value=await fetchStatisticsWithTimeout(match,request.controller.signal);if(request.controller.signal.aborted)throw new DOMException('Cancelled','AbortError');staged.set(detailKey(match.statistics_ref),value);request.completed++;if(statisticsRequest===request&&rawDashboardSnapshot===snapshot){
    const counter=$('[data-statistics-count]');if(counter)counter.textContent=String(request.completed);
  }}};
  Promise.all(Array.from({length:Math.min(2,pending.length)},worker)).then(()=>{
    if(statisticsRequest!==request||request.controller.signal.aborted||rawDashboardSnapshot!==snapshot||statisticsScopeKey(statisticsScopeMatches())!==key)return;
    for(const [ref,value]of staged)statisticsCache.set(ref,value);
  }).catch(error=>{if(statisticsRequest===request&&rawDashboardSnapshot===snapshot&&!request.controller.signal.aborted){statisticsError={key,message:error.message||t('Match statistics are unavailable.','比赛统计暂不可用')};request.controller.abort();}}).finally(()=>{if(statisticsRequest!==request)return;statisticsRequest=null;if(rawDashboardSnapshot===snapshot)render();});
}
function statisticsState(matches=statisticsScopeMatches()){
  const error=statisticsError?.key===statisticsScopeKey(matches)?statisticsError.message:null,request=statisticsRequest;
  return `<div class="match-detail-state card" role="status" aria-live="polite">${error?'':'<div class="spinner"></div>'}<strong>${error?esc(error):t('Loading match statistics','载入比赛统计')}</strong>${error?'<button type="button" class="button button-quiet" data-retry-statistics>'+t('Retry','重试读取')+'</button>':`<span><span data-statistics-count>${request?.completed??0}</span> / ${request?.total??matches.length} ${t('matches','场')}</span>`}</div>`;
}
function cancelMatchDetail(){if(matchDetailRequest){matchDetailRequest.controller.abort();clearTimeout(matchDetailRequest.timeout);matchDetailRequest=null;}}
function cacheMatchDetail(ref,full){const key=detailKey(ref);matchDetailCache.delete(key);matchDetailCache.set(key,full);while(matchDetailCache.size>2)matchDetailCache.delete(matchDetailCache.keys().next().value);matchDetailErrors.delete(key);}
function assertCompleteMatch(value){
  const pending=[value];while(pending.length){const item=pending.pop();if(!item||typeof item!=='object')continue;if(Object.hasOwn(item,'_cs2_deferred')||Object.hasOwn(item,'detail_ref')||Object.hasOwn(item,'_cs2_storage'))throw Error('比赛详情格式无效');for(const child of Object.values(item))if(child&&typeof child==='object')pending.push(child);}
}
async function fetchMatchDetail(match,signal){
  const ref=match?.detail_ref;if(!ref)return match;if(signal?.aborted)throw new DOMException('Cancelled','AbortError');const cached=cachedMatchDetail(match);if(cached)return cached;
  if(ref.match_id!==match.match_id||!/^([a-f0-9]{64})$/.test(ref.content_sha256||'')||!Number.isInteger(ref.decoded_bytes)||ref.decoded_bytes<1||ref.decoded_bytes>MAX_MATCH_BYTES)throw Error('比赛详情索引无效，请刷新数据');
  const response=await fetch(`/api/match?${new URLSearchParams({match_id:ref.match_id,sha256:ref.content_sha256})}`,{headers:{Accept:'application/json'},credentials:'same-origin',cache:'no-store',signal});
  if(!response.ok)throw Error(response.status===401||response.status===403?'请先登录以读取比赛详情':response.status===409?'比赛版本已更新，请刷新数据':response.status===404?'比赛详情暂不可用':`读取比赛详情失败（${response.status}）`);
  const reader=response.body?.getReader();if(!reader)throw Error('无法读取比赛详情');const chunks=[];let length=0;
  try{while(true){if(signal?.aborted)throw new DOMException('Cancelled','AbortError');const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>MAX_MATCH_BYTES||length>ref.decoded_bytes){await reader.cancel();throw Error('比赛详情超过读取上限');}chunks.push(value);}}finally{reader.releaseLock();}
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');if(length!==ref.decoded_bytes)throw Error('比赛详情长度不完整');const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),value=>value.toString(16).padStart(2,'0')).join('');if(hash!==ref.content_sha256)throw Error('比赛详情校验失败，请重试');if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  const full=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));if(full?.match_id!==ref.match_id||!Array.isArray(full.rounds))throw Error('比赛详情格式无效');assertCompleteMatch(full);return full;
}
function desiredDetailMatchId(scope=currentScope()){
  if(['matches','replay'].includes(state.view))return currentMatch()?.match_id??null;
  if(state.view!=='mechanics')return null;let context=labContext(scope);if(state.labWeapon!=='all'&&!context.weapons.includes(state.labWeapon)){state.labWeapon='all';context=labContext(scope);}
  if(state.labTab==='playback'){const rows=aimWindows(context);return rows[Math.min(state.aimIndex,Math.max(0,rows.length-1))]?.match_id??null;}
  if(state.labTab==='targeting'){const rows=context.mechanics.targeting.observations.filter(row=>number(row.first_shot_yaw_error_degrees)!==null);return rows[Math.min(state.targetIndex,Math.max(0,rows.length-1))]?.match_id??null;}
  if(state.labTab==='stopping'){const rows=context.mechanics.stopping.observations;return rows[Math.min(state.stopIndex,Math.max(0,rows.length-1))]?.match_id??null;}
  return null;
}
function requestMatchDetail(id){
  const match=indexedMatch(id),ref=match?.detail_ref,key=detailKey(ref);if(!ref||!needsMatchDetail(id)||matchDetailRequest?.key===key||matchDetailErrors.has(key))return;
  cancelMatchDetail();const controller=new AbortController(),snapshot=rawDashboardSnapshot,request={id,key,controller,timedOut:false,timeout:null};request.timeout=setTimeout(()=>{request.timedOut=true;controller.abort();},30000);matchDetailRequest=request;
  fetchMatchDetail(match,controller.signal).then(full=>{if(controller.signal.aborted||rawDashboardSnapshot!==snapshot||detailKey(indexedMatch(id)?.detail_ref)!==key)return;cacheMatchDetail(ref,full);}).catch(error=>{if(rawDashboardSnapshot===snapshot&&(error.name!=='AbortError'||request.timedOut))matchDetailErrors.set(key,request.timedOut?'读取比赛详情超时':error.message||'比赛详情暂不可用');}).finally(()=>{clearTimeout(request.timeout);if(matchDetailRequest!==request)return;matchDetailRequest=null;if(rawDashboardSnapshot===snapshot&&detailKey(indexedMatch(id)?.detail_ref)===key&&desiredDetailMatchId()===id)render();});
}
function matchDetailState(id,{card=true}={}){const match=indexedMatch(id),error=matchDetailErrors.get(detailKey(match?.detail_ref));return `<div class="match-detail-state ${card?'card':''}" role="status" aria-live="polite">${error?'':'<div class="spinner"></div>'}<strong>${error?esc(error):'载入比赛详情'}</strong><span>${esc(mapName(match?.map_name))}${match?.match_time_verified?` · ${esc(matchTime(match))}`:''}</span>${error?`<button type="button" class="button button-quiet" data-retry-match="${esc(id)}">重试读取</button>`:''}</div>`;}

function aggregate(rounds) {
  const result = {rounds:rounds.length,kills:sum(rounds,'kills'),deaths:sum(rounds,'deaths'),assists:sum(rounds,'assists'),damage:sum(rounds,'damage'),headshot_kills:sum(rounds,'headshot_kills'),kast_rounds:rounds.filter(r=>r.kast===true).length,opening_kills:rounds.filter(r=>r.opening_kill===true).length,opening_deaths:rounds.filter(r=>r.opening_death===true).length,survived_rounds:rounds.filter(r=>r.survived===true).length,traded_rounds:rounds.filter(r=>r.traded===true).length,wins:rounds.filter(r=>r.won===true).length};
  return {...result,adr:ratio(result.damage,result.rounds),kd:ratio(result.kills,result.deaths),headshot_pct:ratio(result.headshot_kills,result.kills,100),kast_pct:ratio(result.kast_rounds,result.rounds,100),win_pct:ratio(result.wins,result.rounds,100)};
}
function filterRounds(match) { return (match.rounds||[]).filter(round=>state.side==='all'||round.side===state.side); }
function knownSum(values){const known=values.map(value=>typeof value==='boolean'?Number(value):number(value));return known.length&&known.every(value=>value!==null)?known.reduce((a,b)=>a+b,0):null;}
function pooledWeapons(rounds){
  if(!rounds.every(round=>round.analysis&&Array.isArray(round.events)))return {};
  const output={};for(const round of rounds)for(const event of round.events){if(!event.weapon||!['kill','damage'].includes(event.type))continue;const row=output[event.weapon]??={kills:0,headshot_kills:0,damage:0};if(event.type==='kill'){row.kills++;if(event.headshot)row.headshot_kills++;}else row.damage+=number(event.damage)||0;}return output;
}
function scopedAnalysis(match,rounds){
  if(state.side==='all')return match.analysis;
  if(!match.analysis||!rounds.length||rounds.some(round=>!round.analysis))return null;
  const rows=rounds.map(round=>round.analysis),original=match.analysis,l2=original.level2||{},l3=original.level3||{};
  const total=(section,key)=>knownSum(rows.map(row=>pathGet(row,`${section}.${key}`)));
  const all=(path)=>rows.flatMap(row=>pathGet(row,path)||[]);
  const means=(section,keys)=>Object.fromEntries(keys.map(key=>{const values=rows.map(row=>number(row[section]?.[key])).filter(value=>value!==null);return [`average_${key}`,values.length?values.reduce((a,b)=>a+b,0)/values.length:null];}));
  const sumMap=(section,key)=>{const map={};for(const row of rows)for(const [name,value]of Object.entries(row[section]?.[key]||{}))map[name]=(map[name]||0)+(number(value)||0);return map;};
  const utility={};for(const key of ['damage','enemy_blind_events','enemy_blind_seconds','team_blind_events','team_blind_seconds','self_blind_events','self_blind_seconds','flash_assists','enemy_blind_events_with_duration','team_blind_events_with_duration','self_blind_events_with_duration'])utility[key]=total('utility',key);
  utility.detonations=Object.fromEntries(['flashbang','smokegrenade','hegrenade','fire'].map(key=>[key,knownSum(rows.map(row=>row.utility?.detonations?.[key]))]));
  const trading=Object.fromEntries(['trade_kills','death_traded','untraded_death'].map(key=>[key,total('trading',key)]));trading.death_traded_pct=ratio(trading.death_traded,(trading.death_traded||0)+(trading.untraded_death||0),100);trading.trade_success_pct=null;
  const episodes=all('engagements'),wins=episodes.filter(e=>e.result==='win').length,losses=episodes.filter(e=>e.result==='loss').length;
  const engagements={observed_episodes:episodes.length,single_opponent_wins:wins,single_opponent_losses:losses,single_opponent_win_pct:ratio(wins,wins+losses,100),unresolved:episodes.filter(e=>e.result==='unresolved').length,mixed_opponent_episodes:episodes.filter(e=>e.result==='mixed').length,gap_seconds:l2.engagements?.gap_seconds??3};
  const openings=rounds.filter(round=>round.opening_kill),openingDeaths=rounds.filter(round=>round.opening_death),openingWins=openings.filter(round=>round.won).length,openingDeathWins=openingDeaths.filter(round=>round.won).length;
  const opening_conversion={opening_kill_rounds:openings.length,wins_after_opening_kill:openingWins,win_pct_after_opening_kill:ratio(openingWins,openings.length,100),opening_death_rounds:openingDeaths.length,wins_after_opening_death:openingDeathWins,win_pct_after_opening_death:ratio(openingDeathWins,openingDeaths.length,100)};
  const roster=rows.filter(row=>row.clutch_roster_verified===true),clutches=rows.map(row=>row.clutch).filter(Boolean),clutchByOpponents={};for(const clutch of clutches){const item=clutchByOpponents[clutch.opponents]??={attempts:0,wins:0};item.attempts++;if(clutch.won)item.wins++;}
  const clutch_summary={roster_verified_rounds:roster.length,attempts:roster.length?clutches.length:null,wins:roster.length?clutches.filter(c=>c.won).length:null,by_opponents:clutchByOpponents};
  const economy={observed_rounds:rows.filter(row=>number(row.economy?.equipment_value)!==null).length,...means('economy',['equipment_value','balance','armor','team_equipment_value','opponent_equipment_value'])};
  const timing=Object.fromEntries(['first_damage_seconds','first_kill_seconds','death_seconds'].map(key=>[`median_${key}`,median(rows.map(row=>row.timing?.[key]))]));
  const shots=all('aim.shot_observations'),aim={...l3.aim};for(const key of ['firearm_shots','shots_with_speed','moving_shots','burst_first_shots_with_speed','moving_burst_first_shots','shots_with_airborne_state','airborne_shots','enemy_firearm_hurt_events','enemy_firearm_damage','firearm_hurt_events_with_hitgroup','head_hurt_events'])aim[key]=total('aim',key);
  aim.moving_shot_pct=ratio(aim.moving_shots,aim.shots_with_speed,100);aim.moving_burst_first_shot_pct=ratio(aim.moving_burst_first_shots,aim.burst_first_shots_with_speed,100);aim.median_shot_speed=shots.length?median(shots.map(shot=>shot.speed)):null;
  const position={...l3.positioning};for(const key of ['alive_position_samples','distance_sample_pairs','sampled_distance_units','teammate_distance_samples','separated_samples'])position[key]=total('positioning',key);
  position.median_nearest_teammate_units=null;position.median_reason='队友距离明细未记录';position.separated_sample_pct=ratio(position.separated_samples,position.teammate_distance_samples,100);position.death_positions=all('positioning.death_positions');position.engagement_positions=all('positioning.engagement_positions');for(const key of ['place_samples','kills_by_place','deaths_by_place'])position[key]=sumMap('positioning',key);
  const bins=new Map();for(const round of rounds){const visits=new Set();const add=(point,death=false)=>{if(number(point.x)===null||number(point.y)===null)return;const bx=Math.floor(point.x/256)*256,by=Math.floor(point.y/256)*256,key=`${bx},${by}`;if(!bins.has(key))bins.set(key,{x:bx,y:by,size:256,position_samples:0,round_visits:0,deaths:0});const cell=bins.get(key);if(death)cell.deaths++;else cell.position_samples++;visits.add(key);};round.positions.forEach(point=>add(point));(round.analysis?.positioning?.death_positions||[]).forEach(point=>add(point,true));for(const key of visits)bins.get(key).round_visits++;}position.hotspots=[...bins.values()].map(cell=>({...cell,deaths_per_100_observed_round_visits:ratio(cell.deaths,cell.round_visits,100),sample_status:cell.round_visits>=10?'observed':'insufficient_sample'}));
  const angleRows=all('level3.crosshair.observations'),paths=angleRows.filter(path=>path.status==='observed'),crosshair={...l3.crosshair,status:paths.length?'observed':'unavailable',burst_windows:angleRows.length,observed_windows:paths.length,median_path_degrees:median(paths.map(path=>path.path_degrees)),median_net_turn_degrees:median(paths.map(path=>path.net_turn_degrees)),median_excess_turn_degrees:median(paths.map(path=>path.excess_turn_degrees)),observations:angleRows};
  const bursts=all('level3.counter_strafe.observations'),speeds=bursts.filter(burst=>number(burst.speed)!==null),stops=bursts.filter(burst=>number(burst.stop_to_shot_ms)!==null),moving=speeds.filter(burst=>burst.speed>(l3.counter_strafe?.stop_speed_threshold??10));
  const counter_strafe={...l3.counter_strafe,status:speeds.length?'observed':'unavailable',first_burst_shots:bursts.length,shots_with_speed:speeds.length,moving_first_burst_shots:moving.length,moving_first_burst_pct:ratio(moving.length,speeds.length,100),complete_movement_windows:bursts.filter(burst=>burst.status==='observed').length,observed_braking_shots:stops.length,median_stop_to_shot_ms:median(stops.map(burst=>burst.stop_to_shot_ms)),observations:bursts};
  const reasonCounts={},statusCounts={};for(const burst of bursts){const status=burst.braking_status||(number(burst.stop_to_shot_ms)!==null?'observed':burst.status==='unavailable'?'unavailable':'not_applicable');statusCounts[status]=(statusCounts[status]||0)+1;if(burst.braking_reason)reasonCounts[burst.braking_reason]=(reasonCounts[burst.braking_reason]||0)+1;}counter_strafe.braking_status_counts=statusCounts;counter_strafe.braking_reason_counts=reasonCounts;counter_strafe.observed_fast_braking_shots=stops.filter(burst=>burst.stop_kind==='fast_brake').length;counter_strafe.observed_slow_stop_shots=stops.filter(burst=>burst.stop_kind==='slow_stop').length;counter_strafe.observed_partial_window_stops=stops.filter(burst=>burst.window_complete===false).length;
  const utility_effects={...l3.utility_effects};for(const key of ['enemy_blind_seconds_union','team_blind_seconds_union','self_blind_seconds_union','reported_duration_events','blind_events_missing_duration','enemy_kills_during_reported_blind','self_kills_during_reported_blind','teammate_deaths_during_reported_team_blind','flash_assists','kills_through_smoke','smoke_detonations','flash_detonations'])utility_effects[key]=knownSum(rows.map(row=>row.level3?.utility_effects?.[key]));utility_effects.blind_interval_coverage_complete=rows.every(row=>row.level3?.utility_effects?.blind_interval_coverage_complete===true);
  const decisions=rows.map(row=>row.level3?.decision_quality).filter(decision=>number(decision?.score)!==null&&Array.isArray(decision.components)&&decision.components.length>=2),components=decisions.flatMap(decision=>decision.components),weight=components.reduce((total,item)=>total+(number(item.weight)||0),0);
  const decision_quality={...l3.decision_quality,score:weight?components.reduce((total,item)=>total+item.weight*item.value,0)/weight:null,scored_rounds:decisions.length,available_weight:weight,possible_weight:100*rounds.length,status:weight?'heuristic':'unavailable',components};
  const preaimRows=all('level3.preaim.observations'),reactionRows=all('level3.reaction.observations');
  const preaim={...l3.preaim,median_deviation_degrees:median(preaimRows.map(row=>row.deviation_degrees)),observations:preaimRows.length},reaction={...l3.reaction,median_estimated_latency_ms:median(reactionRows.map(row=>row.estimated_latency_ms)),observations:reactionRows.length};
  return {...original,scope:{side:state.side,round_numbers:rounds.map(round=>round.round_number)},level2:{...l2,economy,utility,trading,clutches:clutch_summary,timing,engagements,opening_conversion},level3:{...l3,mechanics:rows.some(row=>row.level3?.mechanics)?collectMechanics(rounds.map(round=>({match,round}))):null,aim,positioning:position,crosshair,counter_strafe,utility_effects,decision_quality,preaim,reaction},coverage:{rounds:rounds.length,complete_start_roster_rounds:roster.length,shot_speed_pct:ratio(aim.shots_with_speed,aim.firearm_shots,100),equipment_round_pct:ratio(economy.observed_rounds,rounds.length,100)}};
}
function scopedReplay(match,rounds){
  if(!match.replay)return null;
  const numbers=new Set(rounds.map(round=>round.round_number)),selected=(match.replay.rounds||[]).filter(round=>numbers.has(round.round_number));
  const coverage={...match.replay.coverage};
  if(state.side!=='all'){
    coverage.observed_frames=knownSum(selected.map(round=>Array.isArray(round.frames)?round.frames.length:round.frames?.count));coverage.selected_frames=coverage.observed_frames;
    coverage.observed_kills=selected.reduce((total,round)=>total+(round.kills?.length||0),0);coverage.exact_kill_ticks=new Set(selected.flatMap(round=>(round.kills||[]).map(kill=>kill.tick))).size;
    coverage.missing_kill_ticks=(coverage.missing_kill_ticks||[]).filter(tick=>selected.some(round=>round.start_tick<=tick&&tick<=round.end_tick));
    delete coverage.requested_regular_frames;delete coverage.invalid_state_rows;
    coverage.scope='selected_rounds';
  }
  return {...match.replay,rounds:selected,coverage,scope:{side:state.side,round_numbers:[...numbers],capture_limits_scope:'original_demo'}};
}
function filteredMatches() {
  if(state.view==='overview'&&rawDashboardSnapshot?._cs2_storage?.kind==='workspace')
    return statisticsScopeMatches().map(match=>({...match,filteredRounds:filterRounds(match)}));
  return (state.data?.matches||[]).filter(match => (state.map==='all'||match.map_name===state.map) && (!state.since || match.match_time_verified===true && dayKey(match.match_started_at)>=state.since)).map(matchOverlay).map(match=>{const rounds=filterRounds(match);return {...match,filteredRounds:rounds,replay:scopedReplay(match,rounds),analysis:scopedAnalysis(match,rounds),summary:state.side==='all'?match.summary:{...aggregate(rounds),by_side:{[state.side]:aggregate(rounds)},by_weapon:pooledWeapons(rounds)}};}).filter(match=>match.filteredRounds.length);
}
function currentScope() { const matches=filteredMatches(); const rounds=matches.flatMap(match=>match.filteredRounds); return {matches,rounds,stats:aggregate(rounds)}; }
function currentMatch() { const matches=filteredMatches(); return matches.find(match=>match.match_id===state.selectedId)||matches[0]||null; }
function currentRound(match=currentMatch()) { const rounds=match?.filteredRounds||[]; return rounds.find(round=>round.round_number===state.roundNumber)||rounds[0]||null; }
function ensureSelection() { const match=currentMatch(); state.selectedId=match?.match_id||null; const round=currentRound(match); state.roundNumber=round?.round_number??null; if(round){const count=playbackModel(match,round).frames.length;state.positionIndex=Math.min(state.positionIndex,Math.max(0,count-1));} }
function matchTime(match, full=false) { return match.match_time_verified ? date(match.match_started_at,full) : state.view==='overview'?t('Date unavailable','日期未提供'):'日期未提供'; }
function fullScopeLabel(scope) { return `${scope.matches.length} 场比赛 · ${scope.rounds.length} 个有效回合${state.side==='all'?'':` · ${state.side} 阵营`}`; }
function sectionTitle(title,aside='') {
  const section=esc(String(title).slice(0,120));
  const description=state.view==='overview'?t(`Analyze ${section}`,`分析${section}区块`):`分析${section}区块`;
  const label=state.view==='overview'?t('Analyze with Agent','Agent 分析 ↗'):'Agent 分析 ↗';
  return `<div class="section-title"><h2>${esc(title)}</h2>${aside}<button type="button" class="coach-section-trigger" data-coach-section="${section}" aria-label="${description}">${label}</button></div>`;
}
function detailCell(label,value,note='') { return `<div class="detail-cell"><span>${esc(label)}</span><strong>${esc(value)}</strong>${note?`<small>${esc(note)}</small>`:''}</div>`; }
const palette={mint:'#71e3bb',blue:'#73a8ff',orange:'#f4bd77',violet:'#ad9cf2',red:'#ef8c98',dim:'#7f91a5'};
const quantile=(values,q)=>{const data=values.filter(value=>number(value)!==null).sort((a,b)=>a-b);if(!data.length)return null;const at=(data.length-1)*q,lower=Math.floor(at);return data[lower]+(data[Math.min(lower+1,data.length-1)]-data[lower])*(at-lower);};
const info=(definition)=>definition?`<span class="metric-info" tabindex="0" title="${esc(definition)}" aria-label="${esc(definition)}">i</span>`:'';
function metricTile(label,value,unit='',detail='',definition='',tone='mint'){return `<article class="metric-tile ${tone}"><div class="metric-label">${esc(label)}${info(definition)}</div><div class="metric-number ${String(value).length>8?'compact-value':''}">${esc(value)}${unit&&value!=='—'?`<span>${esc(unit)}</span>`:''}</div><div class="metric-detail">${detail}</div></article>`;}
function chartEmpty(label='暂无样本',note=''){return `<div class="chart-empty pro-empty"><span class="empty-crosshair" aria-hidden="true">⌖</span><strong>${esc(label)}</strong>${note?`<small>${esc(note)}</small>`:''}</div>`;}
function svgChart(title,body,width=640,height=260){return `<div class="pro-chart"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</svg></div>`;}
function axisNumber(value){return format(value,Math.abs(value)<1&&value!==0?2:Math.abs(value)<10&&!Number.isInteger(value)?1:0);}
function lineChart(series,options={}){
  const points=series.flatMap(item=>item.data).filter(point=>number(point.x)!==null&&number(point.y)!==null);if(!points.length)return chartEmpty(options.empty||'暂无曲线样本');
  const w=680,h=270,l=48,r=22,t=20,b=43,pw=w-l-r,ph=h-t-b;
  let minX=options.minX??Math.min(...points.map(p=>p.x)),maxX=options.maxX??Math.max(...points.map(p=>p.x)),minY=options.minY??Math.min(0,...points.map(p=>p.y)),maxY=options.maxY??Math.max(...points.map(p=>p.y));
  if(maxX===minX){minX-=.5;maxX+=.5;}if(maxY===minY)maxY=minY+1;const pad=(maxY-minY)*.1;if(options.minY===undefined&&minY<0)minY-=pad;if(options.maxY===undefined)maxY+=pad;
  const x=value=>l+(value-minX)/(maxX-minX)*pw,y=value=>t+ph-(value-minY)/(maxY-minY)*ph;
  let body=[0,.25,.5,.75,1].map(f=>`<line x1="${l}" x2="${w-r}" y1="${t+ph*f}" y2="${t+ph*f}" class="chart-grid"/><text class="chart-text" x="${l-11}" y="${t+ph*f+4}" text-anchor="end">${axisNumber(maxY-(maxY-minY)*f)}</text>`).join('');
  const ticks=options.integerX?[...new Set([0,.25,.5,.75,1].map(f=>Math.round(minX+(maxX-minX)*f)))].filter(value=>value>=minX&&value<=maxX):[0,.25,.5,.75,1].map(f=>minX+(maxX-minX)*f);body+=ticks.map(value=>`<text class="chart-text" x="${x(value)}" y="${h-22}" text-anchor="middle">${axisNumber(value)}</text>`).join('');
  if(options.zeroLine&&minX<=0&&maxX>=0)body+=`<line x1="${x(0)}" x2="${x(0)}" y1="${t}" y2="${t+ph}" stroke="#61758b" stroke-dasharray="5 5"/><text class="chart-text" x="${x(0)+6}" y="${t+8}">首发</text>`;
  if(number(options.referenceY)!==null)body+=`<line x1="${l}" x2="${w-r}" y1="${y(options.referenceY)}" y2="${y(options.referenceY)}" stroke="#f4bd77" stroke-opacity=".6" stroke-dasharray="5 5"/><text class="chart-text" x="${w-r}" y="${y(options.referenceY)-6}" text-anchor="end">${esc(options.referenceLabel||'')}</text>`;
  for(const item of series){const data=item.data.filter(point=>number(point.x)!==null&&number(point.y)!==null);if(!data.length)continue;const color=item.color||palette.mint,path=data.map((p,i)=>`${i?'L':'M'}${x(p.x)},${y(p.y)}`).join(' ');body+=`<path d="${path}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;if(data.length<70)body+=data.map(p=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="3" fill="${color}" stroke="#111824" stroke-width="1.5"><title>${esc(item.name)} · ${axisNumber(p.x)} ${esc(options.xUnit||'')} / ${axisNumber(p.y)} ${esc(options.yUnit||'')}</title></circle>`).join('');}
  body+=`<text class="chart-unit" x="${l}" y="11">${esc(options.yLabel||options.yUnit||'')}</text><text class="chart-unit" x="${w-r}" y="${h-3}" text-anchor="end">${esc(options.xLabel||options.xUnit||'')}</text>`;
  return svgChart(options.title||'数据曲线',body,w,h)+`<div class="chart-series-legend">${series.filter(item=>item.data.some(point=>number(point.x)!==null&&number(point.y)!==null)).map(item=>`<span><i style="background:${item.color||palette.mint}"></i>${esc(item.name)}</span>`).join('')}</div>`;
}
function histogram(values,options={}){
  const data=values.filter(value=>number(value)!==null);if(!data.length)return chartEmpty(options.empty||'暂无分布样本');
  let edges=options.edges;if(!edges){const min=Math.min(0,...data),max=Math.max(...data),step=(max-min||1)/8;edges=Array.from({length:9},(_,i)=>min+step*i);}
  const bins=edges.slice(0,-1).map((edge,i)=>({low:edge,high:edges[i+1],count:0}));for(const value of data){let index=bins.findIndex((bin,i)=>value>=bin.low&&(value<bin.high||i===bins.length-1&&value<=bin.high));if(index<0&&value>=edges.at(-1))index=bins.length-1;if(index>=0)bins[index].count++;}
  const w=640,h=255,l=38,r=15,t=18,b=47,pw=w-l-r,ph=h-t-b,max=Math.max(1,...bins.map(bin=>bin.count)),slot=pw/bins.length,bw=Math.max(5,slot-10);
  let body=[0,.5,1].map(f=>`<line class="chart-grid" x1="${l}" x2="${w-r}" y1="${t+ph*f}" y2="${t+ph*f}"/><text class="chart-text" x="${l-9}" y="${t+ph*f+4}" text-anchor="end">${Math.round(max*(1-f))}</text>`).join('');
  body+=bins.map((bin,i)=>`<rect x="${l+i*slot+5}" y="${t+ph-bin.count/max*ph}" width="${bw}" height="${Math.max(bin.count?3:0,bin.count/max*ph)}" rx="3" fill="${options.color||palette.mint}" opacity="${.45+i/bins.length*.5}"><title>${axisNumber(bin.low)}–${axisNumber(bin.high)} ${esc(options.unit||'')}：${bin.count} 个样本</title></rect><text class="chart-text" x="${l+i*slot+slot/2}" y="${h-27}" text-anchor="middle">${axisNumber(bin.low)}</text>`).join('');
  body+=`<text class="chart-unit" x="${l}" y="10">样本数</text><text class="chart-unit" x="${w-r}" y="${h-5}" text-anchor="end">${esc(options.label||options.unit||'')}</text>`;
  return svgChart(options.title||'分布',body,w,h)+`<div class="chart-summary"><span><b>${data.length}</b> 样本</span><span>P50 <b>${format(median(data),options.digits??1)}${esc(options.unit||'')}</b></span><span>P90 <b>${format(quantile(data,.9),options.digits??1)}${esc(options.unit||'')}</b></span></div>`;
}
function scatterChart(points,options={}){
  const data=points.filter(point=>number(point.x)!==null&&number(point.y)!==null);if(!data.length)return chartEmpty(options.empty||'暂无配对样本');
  const w=650,h=270,l=48,r=22,t=20,b=45,pw=w-l-r,ph=h-t-b,minX=options.minX??Math.min(0,...data.map(p=>p.x)),maxX=options.maxX??Math.max(1,...data.map(p=>p.x))*1.08,minY=options.minY??Math.min(0,...data.map(p=>p.y)),maxY=options.maxY??Math.max(1,...data.map(p=>p.y))*1.1,x=value=>l+(value-minX)/(maxX-minX||1)*pw,y=value=>t+ph-(value-minY)/(maxY-minY||1)*ph;
  let body=[0,.25,.5,.75,1].map(f=>`<line class="chart-grid" x1="${l}" x2="${w-r}" y1="${t+ph*f}" y2="${t+ph*f}"/><text class="chart-text" x="${l-10}" y="${t+ph*f+4}" text-anchor="end">${axisNumber(maxY-(maxY-minY)*f)}</text><text class="chart-text" x="${l+pw*f}" y="${h-25}" text-anchor="middle">${axisNumber(minX+(maxX-minX)*f)}</text>`).join('');
  body+=data.map(point=>`<circle class="data-point" cx="${x(point.x)}" cy="${y(point.y)}" r="${point.selected?6:3.7}" fill="${point.color||palette.mint}" fill-opacity="${point.selected?1:.65}" stroke="${point.selected?'#fff':'#0f1720'}" stroke-width="${point.selected?1.5:1}" ${point.action?`${point.action} tabindex="0" role="button"`:''}><title>${esc(point.label||`${axisNumber(point.x)} / ${axisNumber(point.y)}`)}</title></circle>`).join('');
  body+=`<text class="chart-unit" x="${l}" y="11">${esc(options.yLabel||'')}</text><text class="chart-unit" x="${w-r}" y="${h-4}" text-anchor="end">${esc(options.xLabel||'')}</text>`;
  return svgChart(options.title||'散点分布',body,w,h);
}
function donutChart(items,centerLabel='样本'){
  const rows=items.filter(item=>number(item.value)!==null&&item.value>0),total=rows.reduce((n,item)=>n+item.value,0);if(!total)return chartEmpty();let offset=0;
  const segments=rows.map(item=>{const size=item.value/total*100,part=`<circle cx="85" cy="85" r="61" fill="none" stroke="${item.color}" stroke-width="15" pathLength="100" stroke-dasharray="${size} ${100-size}" stroke-dashoffset="${-offset}" transform="rotate(-90 85 85)"><title>${esc(item.label)}：${item.value}</title></circle>`;offset+=size;return part;}).join('');
  return `<div class="donut-layout"><svg viewBox="0 0 170 170" role="img" aria-label="${esc(centerLabel)}分类"><circle cx="85" cy="85" r="61" fill="none" stroke="#202d3c" stroke-width="15"/>${segments}<text x="85" y="83" text-anchor="middle" fill="#f1f5f8" font-size="28" font-family="monospace">${total}</text><text x="85" y="105" text-anchor="middle" class="chart-text">${esc(centerLabel)}</text></svg><div class="donut-legend">${items.map(item=>`<div><i style="background:${item.color}"></i><span>${esc(item.label)}</span><strong>${format(item.value)}</strong><small>${percent(ratio(item.value,total,100),0)}</small></div>`).join('')}</div></div>`;
}
function simpleBars(rows,unit=''){const valid=rows.filter(row=>number(row.value)!==null);if(!valid.length)return chartEmpty();const max=Math.max(1,...valid.map(row=>row.value));return `<div class="horizontal-bars">${rows.map(row=>`<div class="hbar-row"><span>${esc(row.label)}</span><div><i style="width:${number(row.value)===null?0:Math.max(0,row.value)/max*100}%;background:${row.color||palette.mint}"></i></div><strong>${format(row.value,unit==='%'?1:0)}${esc(unit)}</strong></div>`).join('')}</div>`;}
function collectMechanics(records,weapon='all'){
  const sections={targeting:[],stopping:[],spray:[]},weapons=new Map();let capturedRounds=0;
  for(const {match,round}of records){const mechanics=round.analysis?.level3?.mechanics;if(!mechanics)continue;capturedRounds++;
    for(const key of Object.keys(sections))for(const observation of mechanics[key]?.observations||[]){if(weapon!=='all'&&observation.weapon!==weapon)continue;sections[key].push({...observation,match_id:match.match_id,map_name:match.map_name,evidence_id:`${match.match_id}:r${round.round_number}`});}
    for(const row of mechanics.weapon_breakdown||[]){if(weapon!=='all'&&row.weapon!==weapon)continue;const existing=weapons.get(row.weapon)||{weapon:row.weapon,bursts:0,shots:0,hit_shots:0};for(const key of ['bursts','shots','hit_shots'])existing[key]+=(number(row[key])||0);weapons.set(row.weapon,existing);}
  }
  const targeted=sections.targeting.filter(row=>number(row.first_shot_yaw_error_degrees)!==null),eligible=sections.stopping.filter(row=>row.eligible===true),sprays=sections.spray,shots=sum(sprays,'shots'),hits=sum(sprays,'hit_shots');
  const indices=new Map();for(const burst of sprays)for(const point of burst.trace||[]){if(!Number.isInteger(point.shot_index))continue;const row=indices.get(point.shot_index)||{shot_index:point.shot_index,shots:0,hit_shots:0,damage:0};row.shots++;if(point.hit===true)row.hit_shots++;row.damage+=number(point.damage)||0;indices.set(point.shot_index,row);}
  return {version:'1.0',targeting:{observations:sections.targeting,associated_bursts:sections.targeting.length,observed_bursts:targeted.length,aligned_first_shots:targeted.filter(row=>row.first_shot_yaw_error_degrees<=2).length,first_shot_alignment_pct:ratio(targeted.filter(row=>row.first_shot_yaw_error_degrees<=2).length,targeted.length,100),median_first_shot_yaw_error_degrees:median(targeted.map(row=>row.first_shot_yaw_error_degrees)),median_primary_correction_degrees:median(sections.targeting.map(row=>row.primary_correction_degrees)),median_secondary_correction_degrees:median(sections.targeting.map(row=>row.secondary_correction_degrees))},stopping:{observations:sections.stopping,eligible_opportunities:eligible.length,stopped_in_time:eligible.filter(row=>row.success===true).length,stop_before_fire_pct:ratio(eligible.filter(row=>row.success===true).length,eligible.length,100),unknown_opportunities:sections.stopping.filter(row=>row.eligible===null).length},spray:{observations:sprays,bursts:sprays.length,shots,hit_shots:hits,shot_hit_pct:ratio(hits,shots,100),median_vertical_countermotion_pct:median(sprays.map(row=>row.vertical_countermotion_pct)),vertical_countermotion_pairs:knownSum(sprays.map(row=>row.vertical_countermotion_pairs)),vertical_recoil_change_pairs:knownSum(sprays.map(row=>row.vertical_recoil_change_pairs)),vertical_countermotion_pct:ratio(knownSum(sprays.map(row=>row.vertical_countermotion_pairs)),knownSum(sprays.map(row=>row.vertical_recoil_change_pairs)),100),shot_index_breakdown:[...indices.values()].sort((a,b)=>a.shot_index-b.shot_index).map(row=>({...row,shot_hit_pct:ratio(row.hit_shots,row.shots,100)}))},weapon_breakdown:[...weapons.values()].map(row=>{const targets=targeted.filter(obs=>obs.weapon===row.weapon),stops=eligible.filter(obs=>obs.weapon===row.weapon);return {...row,shot_hit_pct:ratio(row.hit_shots,row.shots,100),targeted_bursts:targets.length,median_first_shot_yaw_error_degrees:median(targets.map(obs=>obs.first_shot_yaw_error_degrees)),stopping_opportunities:stops.length,stopped_in_time:stops.filter(obs=>obs.success===true).length,stop_before_fire_pct:ratio(stops.filter(obs=>obs.success===true).length,stops.length,100),spray_bursts:sprays.filter(obs=>obs.weapon===row.weapon).length};}).sort((a,b)=>b.shots-a.shots),coverage:{captured_rounds:capturedRounds,total_rounds:records.length}};
}
function labContext(scope){
  const matches=state.labScope==='match'?[currentMatch()].filter(Boolean):scope.matches,records=matches.flatMap(match=>match.filteredRounds.map(round=>({match,round}))),all=collectMechanics(records),weapons=[...new Set([...all.weapon_breakdown.map(row=>row.weapon),...records.flatMap(({round})=>(round.analysis?.level3?.crosshair?.observations||[]).map(row=>row.weapon))])].filter(Boolean),mechanics=state.labWeapon==='all'?all:collectMechanics(records,state.labWeapon);
  const rawShots=records.flatMap(({match,round})=>(round.analysis?.aim?.shot_observations||[]).filter(shot=>state.labWeapon==='all'||shot.weapon===state.labWeapon).map(shot=>({...shot,match_id:match.match_id,round_number:round.round_number}))),motion=records.flatMap(({match,round})=>(round.analysis?.level3?.counter_strafe?.observations||[]).filter(shot=>state.labWeapon==='all'||shot.weapon===state.labWeapon).map(shot=>({...shot,match_id:match.match_id,round_number:round.round_number,evidence_id:`${match.match_id}:r${round.round_number}`})));
  return {matches,records,mechanics,weapons,rawShots,motion};
}
function burstSelect(observations,kind,index){return `<select class="burst-selector" data-burst-kind="${kind}" aria-label="选择射击序列">${observations.map((row,i)=>`<option value="${i}" ${i===index?'selected':''}>${esc(weaponName(row.weapon))} · R${row.round_number} · ${esc(mapName(row.map_name))} · #${i+1}</option>`).join('')}</select>`;}
function burstMeta(row){return row?`<div class="burst-meta"><span class="weapon-tag">${esc(weaponName(row.weapon))}</span><span>R${row.round_number} · ${esc(mapName(row.map_name))}</span><button type="button" class="text-button" data-evidence="${esc(row.evidence_id)}">回合详情 ↗</button><button type="button" class="text-button" data-open-replay="${esc(row.match_id)}" data-round-target="${row.round_number}">雷达回放 ↗</button></div>`:'';}
function targetingLab(context){
  const t=context.mechanics.targeting,rows=t.observations.filter(row=>number(row.first_shot_yaw_error_degrees)!==null),index=Math.min(state.targetIndex,Math.max(0,rows.length-1)),selected=rows[index];
  const def='在后续造成伤害的片段中，准星朝向与关联对手的 XY 方位角差；分母为有效伤害关联窗口。',trace=selected?.trace||[];
  return `<div class="metric-grid four">${metricTile('首发水平对齐',format(t.first_shot_alignment_pct,1),'%',`${t.aligned_first_shots} / ${t.observed_bursts} 伤害关联窗口 · ≤2°`,def)}${metricTile('首发水平角差',format(t.median_first_shot_yaw_error_degrees,2),'°',`中位数 · ${t.observed_bursts} 样本`,def,'blue')}${metricTile('一次定位变化',format(t.median_primary_correction_degrees,2),'°','开枪前 · 目标相对角差','初始绝对角差减首发绝对角差，包含双方位移；负值表示角差扩大。','violet')}${metricTile('二次修正变化',format(t.median_secondary_correction_degrees,2),'°','开枪后 · 目标相对角差','首发绝对角差减后续最小绝对角差，包含双方位移。','orange')}</div>
  <div class="analytics-grid two"><article class="card">${sectionTitle('首发角差分布',`<span class="micro-label">${rows.length} WINDOWS</span>`)}${histogram(rows.map(row=>row.first_shot_yaw_error_degrees),{edges:[0,.5,1,2,5,10,20,45,90,180],unit:'°',label:'首发水平角差 / °',title:'首发水平角差分布'})}</article><article class="card">${sectionTitle('起始角差 × 首发角差',info('每个点为一个目标关联序列；点击查看对应轨迹。'))}${scatterChart(rows.map((row,i)=>({x:row.initial_yaw_error_degrees,y:row.first_shot_yaw_error_degrees,color:row.hit_shots?palette.mint:palette.blue,selected:i===index,action:`data-target-index="${i}"`,label:`${weaponName(row.weapon)} · R${row.round_number} · 起始 ${format(row.initial_yaw_error_degrees,2)}° / 首发 ${format(row.first_shot_yaw_error_degrees,2)}°`})),{xLabel:'起始角差 / °',yLabel:'首发角差 / °',title:'起始与首发水平角差'})}<div class="chart-foot"><span>点击散点选择序列</span><span>${rows.length} 样本</span></div></article></div>
  <article class="card trace-card">${sectionTitle('目标方向追踪',rows.length?burstSelect(rows,'target',index):'')} ${selected?burstMeta(selected):''}${selected&&needsMatchDetail(selected.match_id)?matchDetailState(selected.match_id,{card:false}):lineChart([{name:'水平角差',color:palette.blue,data:trace.map(point=>({x:point.offset_ms,y:point.yaw_error_degrees}))}],{title:'目标关联序列水平角差曲线',xLabel:'相对首发 / ms',yLabel:'水平角差 / °',zeroLine:true,xUnit:'ms',yUnit:'°'})}${selected?`<div class="trace-metrics"><div><span>关联对手</span><strong>${esc(selected.target_name||'—')}</strong></div><div><span>开枪 / 关联伤害</span><strong>${selected.shots} / ${selected.hit_shots}</strong></div><div><span>有效伤害</span><strong>${format(selected.damage)} HP</strong></div><div title="首发到首次关联伤害事件的间隔"><span>首发 → 首次伤害</span><strong>${format(selected.first_hit_delay_ms)} ms</strong></div></div>`:''}</article>`;
}
function stoppingLab(context){
  const s=context.mechanics.stopping,rows=s.observations,index=Math.min(state.stopIndex,Math.max(0,rows.length-1)),selected=rows[index],eligible=rows.filter(row=>row.eligible===true),known=context.rawShots.filter(row=>number(row.speed)!==null),moving=known.filter(row=>row.speed>10),timed=context.motion.filter(row=>number(row.stop_to_shot_ms)!==null),states=[{label:'到位后开枪',value:eligible.filter(row=>row.success===true).length,color:palette.mint},{label:'移动中开枪',value:eligible.filter(row=>row.success===false&&row.reason==='moving_at_fire').length,color:palette.orange},{label:'停步未持续',value:eligible.filter(row=>row.success===false&&row.reason!=='moving_at_fire').length,color:palette.violet},{label:'非停步机会',value:rows.filter(row=>row.eligible===false).length,color:palette.blue},{label:'未判定',value:rows.filter(row=>row.eligible===null).length,color:palette.dim}];
  return `<div class="metric-grid four">${metricTile('停步到位率',format(s.stop_before_fire_pct,1),'%',`${s.stopped_in_time} / ${s.eligible_opportunities} 次机会`,'分母为观测到此前地面移动的首发机会；到位条件为连续两帧 ≤10 units/s。')}${metricTile('开枪时移动占比',format(ratio(moving.length,known.length,100),1),'%',`${moving.length} / ${known.length} 发 · >10 units/s`,'开枪时点的水平速度；包含序列内各发。','orange')}${metricTile('停步 → 首发',format(median(timed.map(row=>row.stop_to_shot_ms))),'ms',`${timed.length} 组停步样本`,'从持续低速区间开始至首发的观测间隔。','blue')}${metricTile('首发机会',s.eligible_opportunities?format(s.eligible_opportunities):'—','',`${rows.length} 个首发序列`,'已观测前序地面移动的首发机会数量。','violet')}</div>
  <div class="analytics-grid two"><article class="card">${sectionTitle('首发状态构成',`<span class="micro-label">OPPORTUNITIES</span>`)}${donutChart(states,'首发序列')}</article><article class="card">${sectionTitle('停步后开枪间隔',info('仅统计观测到持续停步的首发。'))}${histogram(timed.map(row=>row.stop_to_shot_ms),{edges:[0,25,50,100,150,250,500,1000],unit:'ms',digits:0,label:'停步 → 首发 / ms',color:palette.blue})}</article></div>
  <div class="analytics-grid two"><article class="card">${sectionTitle('前序速度 × 开枪速度',info('点击样本查看速度曲线。'))}${scatterChart(rows.map((row,i)=>({x:row.prior_peak_speed,y:row.speed,color:row.success===true?palette.mint:row.eligible===true?palette.orange:palette.dim,selected:i===index,action:`data-stop-index="${i}"`,label:`${weaponName(row.weapon)} · R${row.round_number} · ${format(row.speed,1)} units/s`})),{title:'前序与首发时点速度',xLabel:'前序峰值 / units/s',yLabel:'首发速度 / units/s'})}</article><article class="card">${sectionTitle('开枪速度分布',`<span class="micro-label">${known.length} SHOTS</span>`)}${histogram(known.map(row=>row.speed),{edges:[0,1,10,40,80,120,180,240,300],unit:'u/s',label:'水平速度 / units/s',color:palette.orange})}</article></div>
  <article class="card trace-card">${sectionTitle('移动 → 首发速度轨迹',rows.length?burstSelect(rows,'stop',index):'')}${burstMeta(selected)}${selected&&needsMatchDetail(selected.match_id)?matchDetailState(selected.match_id,{card:false}):lineChart([{name:'水平速度',color:palette.mint,data:(selected?.trace||[]).map(point=>({x:point.offset_ms,y:point.speed}))}],{title:'首发前后水平速度',xLabel:'相对首发 / ms',yLabel:'速度 / units/s',zeroLine:true,referenceY:10,referenceLabel:'停步阈值 10',xUnit:'ms',yUnit:'u/s'})}${selected?`<div class="trace-metrics"><div><span>机会状态</span><strong>${selected.eligible===true?(selected.success?'已到位':selected.reason==='moving_at_fire'?'移动中开枪':'停步未持续'):selected.eligible===false?({airborne_at_fire:'空中',stationary_before_fire:'原本静止',no_prior_movement:'原本静止',already_stationary:'原本静止'}[selected.reason]||'非停步机会'):selected.reason==='landing_transition'?'落地瞬间':'未判定'}</strong></div><div><span>开枪速度</span><strong>${format(selected.speed,1)} u/s</strong></div><div><span>前序峰值</span><strong>${format(selected.prior_peak_speed,1)} u/s</strong></div><div><span>停步 → 首发</span><strong>${format(selected.stop_to_shot_ms)} ms</strong></div></div>`:''}</article>`;
}
function sprayLab(context){
  const s=context.mechanics.spray,rows=s.observations,index=Math.min(state.sprayIndex,Math.max(0,rows.length-1)),selected=rows[index],trace=selected?.trace||[],punchBase=trace.find(point=>number(point.punch_pitch_degrees)!==null)?.punch_pitch_degrees,shotRows=s.shot_index_breakdown;
  return `<div class="metric-grid four">${metricTile('连射伤害关联率',format(s.shot_hit_pct,1),'%',`${s.hit_shots} / ${s.shots} 发`,'自动武器连续 ≥3 发中，被同武器敌方伤害关联的独立开枪数 / 开枪数。')}${metricTile('连续射击序列',rows.length?format(rows.length):'—','组',`${format(s.shots)} 发记录`,'自动武器连续至少3发；各发间隔不超过0.3秒。','blue')}${metricTile('视角反向修正占比',format(s.vertical_countermotion_pct,1),'%',rows.some(row=>(row.trace||[]).some(point=>number(point.punch_pitch_degrees)!==null))?`${format(s.vertical_countermotion_pairs)} / ${format(s.vertical_recoil_change_pairs)} 观测区间`:'后坐力角未记录','视角俯仰与后坐力角变化方向相反的区间占比。','violet')}${metricTile('平均序列长度',format(ratio(s.shots,rows.length),1),'发',`${rows.length} 组序列`,'当前筛选下的连射总发数 / 序列数。','orange')}</div>
  <div class="analytics-grid two"><article class="card">${sectionTitle('各发次伤害关联率',info('同一序列的每个发次仅计一次。'))}${lineChart([{name:'伤害关联率',color:palette.mint,data:shotRows.map(row=>({x:row.shot_index,y:row.shot_hit_pct}))}],{title:'连射发次与伤害关联率',xLabel:'连射发次',integerX:true,yLabel:'关联率 / %',minY:0,maxY:100})}<div class="chart-foot"><span>自动武器 · ≥3 发序列</span><span>${shotRows.length} 个发次</span></div></article><article class="card">${sectionTitle('水平 × 垂直视角跨度',info('每个点对应一组连射；点击查看完整轨迹。'))}${scatterChart(rows.map((row,i)=>({x:row.horizontal_view_span_degrees,y:row.vertical_view_span_degrees,color:row.hit_shots?palette.violet:palette.dim,selected:i===index,action:`data-spray-index="${i}"`,label:`${weaponName(row.weapon)} · R${row.round_number} · ${row.shots} 发 / ${row.hit_shots} 发关联伤害`})),{title:'连射视角跨度',xLabel:'水平跨度 / °',yLabel:'垂直跨度 / °'})}</article></div>
  <article class="card trace-card">${sectionTitle('连射视角',rows.length?burstSelect(rows,'spray',index):'')}${selected&&!trace.some(point=>number(point.punch_pitch_degrees)!==null)?'<div class="series-unavailable">后坐力角未记录</div>':''}${burstMeta(selected)}${lineChart([{name:'垂直视角 Δ',color:palette.mint,data:trace.map(point=>({x:point.offset_ms,y:point.pitch_delta_degrees}))},{name:'后坐力角 Δ',color:palette.orange,data:trace.map(point=>({x:point.offset_ms,y:number(point.punch_pitch_degrees)!==null&&number(punchBase)!==null?point.punch_pitch_degrees-punchBase:null}))},{name:'水平视角 Δ',color:palette.violet,data:trace.map(point=>({x:point.offset_ms,y:point.yaw_delta_degrees}))}],{title:'连续射击视角与后坐力观测曲线',xLabel:'相对首发 / ms',yLabel:'变化 / °',xUnit:'ms',yUnit:'°',zeroLine:true})}${selected?`<div class="shot-strip">${trace.filter(point=>Number.isInteger(point.shot_index)).map(point=>`<span class="shot-chip ${point.hit?'hit':''}" title="第${point.shot_index}发 · ${format(point.damage)} HP"><b>${point.shot_index}</b><i>${point.hit?'●':'·'}</i></span>`).join('')}</div><div class="trace-metrics"><div><span>发数 / 关联伤害</span><strong>${selected.shots} / ${selected.hit_shots}</strong></div><div><span>有效伤害</span><strong>${format(selected.damage)} HP</strong></div><div><span>持续时间</span><strong>${format(selected.duration_ms)} ms</strong></div><div><span>反向修正占比</span><strong>${percent(selected.vertical_countermotion_pct)}</strong></div></div>`:''}</article>`;
}
function weaponLab(context){
  const rows=context.mechanics.weapon_breakdown;
  return `<div class="analytics-grid two"><article class="card">${sectionTitle('武器伤害关联率',info('独立开枪与敌方伤害事件关联；一发多伤只计一次。'))}${simpleBars(rows.map((row,i)=>({label:weaponName(row.weapon),value:row.shot_hit_pct,color:[palette.mint,palette.blue,palette.violet,palette.orange][i%4]})),'%')}</article><article class="card">${sectionTitle('武器停步到位率',`<span class="micro-label">ELIGIBLE FIRST SHOTS</span>`)}${simpleBars(rows.filter(row=>row.stopping_opportunities).map((row,i)=>({label:weaponName(row.weapon),value:row.stop_before_fire_pct,color:i%2?palette.blue:palette.mint})),'%')}</article></div><article class="card no-padding"><div class="card-header">${sectionTitle('武器明细',`<span class="micro-label">${rows.length} WEAPONS</span>`)}</div><div class="table-scroll"><table class="data-table"><thead><tr><th>武器</th><th class="number">开枪</th><th class="number">关联伤害</th><th class="number">关联率</th><th class="number">首发角差</th><th class="number">停步到位</th><th class="number">连射序列</th></tr></thead><tbody>${rows.length?rows.map(row=>`<tr><td><button type="button" class="weapon-row-button" data-lab-weapon="${esc(row.weapon)}">${weaponGlyph(row.weapon)}${esc(weaponName(row.weapon))}</button></td><td class="number">${format(row.shots)}</td><td class="number">${format(row.hit_shots)}</td><td class="number teal-text">${percent(row.shot_hit_pct)}</td><td class="number">${format(row.median_first_shot_yaw_error_degrees,2)}°</td><td class="number">${percent(row.stop_before_fire_pct)}<small>${row.stopped_in_time} / ${row.stopping_opportunities}</small></td><td class="number">${row.spray_bursts}</td></tr>`).join(''):'<tr><td class="table-empty" colspan="7">暂无武器观测数据</td></tr>'}</tbody></table></div></article>`;
}

const wrappedAngle=value=>((value+180)%360+360)%360-180;
function aimWindows(context){
  const result=[];
  for(const {match,round} of context.records){
    const level3=round.analysis?.level3||{},playback=level3.mechanics?.aim_playback,meta={match_id:match.match_id,map_name:match.map_name,round_number:round.round_number,source_sha256:match.provenance?.source_sha256??match.provenance?.sha256??null,detail_revision:match.detail_ref?.content_sha256??`${match.analysis_version||match.analysis?.version||''}:${match.parsed_at||''}`,tickrate:number(match.provenance?.tickrate)||64,evidence_id:`${match.match_id}:r${round.round_number}`};
    if(playback?.windows?.length){for(const window of playback.windows){if(state.labWeapon!=='all'&&window.weapon!==state.labWeapon)continue;const fields=playback.point_fields||['tick','yaw_delta_degrees','pitch_delta_degrees','x','y','z'],shotFields=playback.shot_fields||['tick','shot_index','hit','damage','target_indices'];const unpack=(row,names)=>Array.isArray(row)?Object.fromEntries(names.map((name,i)=>[name,row[i]])):row,trajectory=window.trajectory?aimTrajectoryCache.get(window):window;result.push({...window,...trajectory,...meta,points:(trajectory?.points||[]).map(row=>unpack(row,fields)),shot_markers:(window.shot_markers||[]).map(row=>unpack(row,shotFields)),targets:(trajectory?.targets||[]).map(target=>({...target,points:(target.points||[]).map(row=>unpack(row,fields))})),trajectory_source:window.trajectory?window:null,legacy:false});}continue;}
    for(const [i,window]of (level3.crosshair?.observations||[]).entries()){
      if(window.status!=='observed'||(!window.trace?.length&&!window._cs2_deferred?.trace)||state.labWeapon!=='all'&&window.weapon!==state.labWeapon)continue;
      if(window._cs2_deferred?.trace){const shot=(round.analysis?.aim?.shot_observations||[]).find(shot=>shot.tick===window.tick&&shot.weapon===window.weapon);result.push({...meta,burst_id:`legacy-${round.round_number}-${i}`,tick:window.tick,end_tick:window.tick,tickrate:number(match.provenance?.tickrate)||64,weapon:window.weapon,shots:1,points:[],targets:[],shot_markers:[{tick:window.tick,shot_index:1,hit:null,damage:null,speed:shot?.speed}],metrics:{acquisition_path_degrees:window.path_degrees,acquisition_net_degrees:window.net_turn_degrees,excess_path_degrees:window.excess_turn_degrees},legacy:true});continue;}
      const first=window.trace.find(point=>point.tick===window.tick)||window.trace.at(-1),rate=number(match.provenance?.tickrate)||64;
      let lastYaw=first.yaw,unwrapped=0;const points=window.trace.map((point,index)=>{if(index===0){lastYaw=point.yaw;unwrapped=wrappedAngle(point.yaw-first.yaw);}else{unwrapped+=wrappedAngle(point.yaw-lastYaw);lastYaw=point.yaw;}return {tick:point.tick,yaw_delta_degrees:unwrapped,pitch_delta_degrees:point.pitch-first.pitch};});
      const shot=(round.analysis?.aim?.shot_observations||[]).find(shot=>shot.tick===window.tick&&shot.weapon===window.weapon);
      result.push({...meta,burst_id:`legacy-${round.round_number}-${i}`,tick:window.tick,end_tick:window.tick,start_tick:points[0].tick,finish_tick:points.at(-1).tick,tickrate:rate,weapon:window.weapon,shots:1,points,targets:[],shot_markers:[{tick:window.tick,shot_index:1,hit:null,damage:null,speed:shot?.speed}],metrics:{acquisition_path_degrees:window.path_degrees,acquisition_net_degrees:window.net_turn_degrees,excess_path_degrees:window.excess_turn_degrees},legacy:true});
    }
  }
  return result.filter(window=>state.aimOutcome==='all'||state.aimOutcome==='hit'&&window.shot_markers.some(shot=>shot.hit===true)||state.aimOutcome==='unlinked'&&!Number.isInteger(window.primary_target_index)&&!window.targets.some(target=>target.damage_associated===true));
}
function aimReferenceWindow(window){
  if(!window)return null;const candidates=window.targets||[],primary=Number.isInteger(window.primary_target_index)?window.primary_target_index:candidates.findIndex(target=>target.damage_associated===true),first=aimPointAt(window.points,window.tick);
  const nearest=primary<0&&first?candidates.map((target,index)=>({index,point:aimPointAt(target.points,window.tick)})).filter(row=>number(row.point?.yaw_delta_degrees)!==null).sort((a,b)=>Math.abs(wrappedAngle(a.point.yaw_delta_degrees-first.yaw_delta_degrees))-Math.abs(wrappedAngle(b.point.yaw_delta_degrees-first.yaw_delta_degrees)))[0]?.index:-1;
  const index=state.aimReference==='auto'?(primary>=0?primary:nearest??-1):state.aimReference==='none'?-1:Number(state.aimReference),target=candidates[index],manual=Boolean(target&&index!==primary),targetFirst=target&&aimPointAt(target.points,window.tick),metrics={...window.metrics};
  if(!target){metrics.first_shot_yaw_error_degrees=null;metrics.first_shot_pitch_error_degrees=null;metrics.overshoot_count=null;}
  if(manual){metrics.first_shot_pitch_error_degrees=number(first?.pitch_delta_degrees)!==null&&number(targetFirst?.pitch_delta_degrees)!==null?targetFirst.pitch_delta_degrees-first.pitch_delta_degrees:null;metrics.first_shot_yaw_error_degrees=number(first?.yaw_delta_degrees)!==null&&number(targetFirst?.yaw_delta_degrees)!==null?Math.abs(wrappedAngle(targetFirst.yaw_delta_degrees-first.yaw_delta_degrees)):null;metrics.overshoot_count=null;}
  return {...window,candidate_targets:candidates,targets:target?[{...target,reference_index:index}]:[],reference_index:index,reference_manual:manual,reference_auto_nearest:state.aimReference==='auto'&&primary<0&&Boolean(target),metrics};
}
function selectedAimWindow(){const context=labContext(currentScope()),rows=aimWindows(context);return aimReferenceWindow(rows[Math.min(state.aimIndex,Math.max(0,rows.length-1))]||null);}
function aimPractice(window){
  if(!window)return [];
  const m=window.metrics||{},steps=[];
  if(window.reference_manual)steps.push({title:'参考方位转移练习',text:'以当前参考对手方位作为练习终点，比较一次转移后的角差与额外转向。'});
  if(!window.reference_manual&&number(m.first_shot_yaw_error_degrees)!==null&&Math.abs(m.first_shot_yaw_error_degrees)>2)steps.push({title:'先对齐，再开枪',text:`本段首发水平角差 ${format(Math.abs(m.first_shot_yaw_error_degrees),2)}°。练习横移停步后，让准星先接近目标方位，再点射。`});
  if((m.overshoot_count||0)>0)steps.push({title:'减少来回修正',text:`本段越过目标方位 ${m.overshoot_count} 次。用一次拉准加小幅修正完成定位，降低末段过冲。`});
  if(number(m.excess_path_degrees)!==null&&m.excess_path_degrees>1)steps.push({title:'缩短定位路径',text:`本段额外转向 ${format(m.excess_path_degrees,2)}°。练习两个固定点之间的直接转移，对比相同武器的路径与净转角。`});
  if(window.shot_markers.some(shot=>number(shot.speed)!==null&&shot.speed>10))steps.push({title:'停稳后点射',text:'本段存在移动中开枪。练习横移、停步、单发的固定节奏，并对照开枪速度。'});
  if(!steps.length)steps.push({title:window.targets.length?'巩固首发节奏':'固定点转移练习',text:window.targets.length?'重复相同距离的短点射，比较首发角差与开枪后的视角稳定性。':'选两个固定点练习直接定位，比较路径、净转角与末段稳定性。'});
  return steps.slice(0,3);
}
function aimDisplayMode(clip){
  const key=nativeClipKey(clip);return aimViewChoices.get(key)||(aimNativeAvailability.get(key)===true?'native':'angles');
}
function rememberAimView(clip,mode){
  if(!clip||!['native','angles'].includes(mode))return;
  const key=nativeClipKey(clip);aimViewChoices.delete(key);aimViewChoices.set(key,mode);
  while(aimViewChoices.size>64)aimViewChoices.delete(aimViewChoices.keys().next().value);
  state.aimView=mode;
}
function refreshAimViewControls(clip){
  state.aimView=aimDisplayMode(clip);
  $$('[data-aim-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.aimView===state.aimView)));
  const label=$('.aim-evidence-label');if(label)label.textContent=state.aimView==='native'?'CS2 原生动画':'Demo 视角观测';
}
function requestAimNativeAvailability(clip){
  if(!clip||clip.legacy)return;const key=nativeClipKey(clip);
  if(aimViewChoices.get(key)==='native'||aimNativeAvailability.has(key)||aimNativeRequests.has(key))return;
  for(const [pendingKey,pending] of aimNativeRequests)if(pendingKey!==key)pending.abort();
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);aimNativeRequests.set(key,controller);
  Promise.resolve().then(()=>fetch(`/api/native-jobs?match_id=${encodeURIComponent(clip.match_id)}&burst_id=${encodeURIComponent(clip.burst_id)}`,{credentials:'same-origin',cache:'no-store',signal:controller.signal}))
    .then(async response=>{if(!response.ok)throw Error('native_status_unavailable');const value=await response.json(),artifact=value.clips?.find(row=>nativeArtifactMatches(row,clip)&&row.artifacts?.some(item=>item.kind==='pov'&&typeof item.artifact_id==='string')&&typeof row.job_id==='string');aimNativeAvailability.set(key,Boolean(artifact));while(aimNativeAvailability.size>64)aimNativeAvailability.delete(aimNativeAvailability.keys().next().value);
      const selected=state.view==='mechanics'&&state.labTab==='playback'?selectedAimWindow():null;
      if(selected&&nativeClipKey(selected)===key&&!aimViewChoices.has(key)&&!state.aimPlaying){refreshAimViewControls(selected);updateAimFrame(selected);}
    }).catch(()=>{aimNativeAvailability.set(key,false);}).finally(()=>{clearTimeout(timeout);aimNativeRequests.delete(key);});
}
function aimPlaybackLab(context){
  const rows=aimWindows(context);state.aimIndex=Math.min(state.aimIndex,Math.max(0,rows.length-1));const selected=aimReferenceWindow(rows[state.aimIndex]),m=selected?.metrics||{},shots=selected?.shot_markers||[];if(selected)state.aimView=aimDisplayMode(selected);
  if(selected&&needsMatchDetail(selected.match_id))return `<article class="card aim-player-card">${sectionTitle('定位轨迹回放',`<span class="micro-label">${rows.length} CLIPS</span>`)}<div class="aim-clip-picker"><button type="button" class="icon-button" data-aim-step="-1" aria-label="上一个射击片段" ${state.aimIndex===0?'disabled':''}>‹</button>${burstSelect(rows,'aim',state.aimIndex)}<button type="button" class="icon-button" data-aim-step="1" aria-label="下一个射击片段" ${state.aimIndex===rows.length-1?'disabled':''}>›</button></div>${burstMeta(selected)}${matchDetailState(selected.match_id,{card:false})}</article>`;
  return `<article class="card aim-player-card">${sectionTitle('定位轨迹回放',`<div class="aim-window-tools"><label><span class="sr-only">射击片段筛选</span><select id="aim-outcome" aria-label="射击片段筛选">${[['all','全部射击'],['hit','有关联伤害'],['unlinked','无关联目标']].map(([value,label])=>`<option value="${value}" ${state.aimOutcome===value?'selected':''}>${label}</option>`).join('')}</select></label><span class="micro-label">${rows.length} CLIPS</span></div>`)}${selected?`<div class="aim-clip-picker"><button type="button" class="icon-button" data-aim-step="-1" aria-label="上一个射击片段" ${state.aimIndex===0?'disabled':''}>‹</button>${burstSelect(rows,'aim',state.aimIndex)}<button type="button" class="icon-button" data-aim-step="1" aria-label="下一个射击片段" ${state.aimIndex===rows.length-1?'disabled':''}>›</button></div>${burstMeta(selected)}${selected.candidate_targets.length?`<label class="aim-reference-picker"><span>参考对手</span><select id="aim-reference" aria-label="选择参考对手"><option value="auto" ${state.aimReference==='auto'?'selected':''}>${selected.candidate_targets.some(target=>target.damage_associated)?'自动 · 伤害关联目标':'自动 · 最近水平角参考'}</option><option value="none" ${state.aimReference==='none'?'selected':''}>仅准星轨迹</option>${selected.candidate_targets.map((target,i)=>`<option value="${i}" ${state.aimReference===String(i)?'selected':''}>${esc(target.name||`对手 ${i+1}`)}${target.damage_associated?' · 关联伤害':' · 参考'}</option>`).join('')}</select></label>`:''}<div class="aim-view-toolbar"><div class="segmented-control" role="group" aria-label="轨迹显示模式">${[['native','原生回放'],['angles','视角轨迹']].map(([key,label])=>`<button type="button" data-aim-view="${key}" aria-pressed="${state.aimView===key}">${label}</button>`).join('')}</div><span class="aim-evidence-label">${state.aimView==='native'?'CS2 原生动画':'Demo 视角观测'}</span></div><div class="aim-player-layout"><div class="aim-canvas-shell"><div class="aim-stage" id="aim-stage"><div class="aim-stage-label"><span id="aim-view-label">AIM REPLAY</span><span id="aim-geometry-label"></span></div><div id="aim-svg"></div><div class="aim-stage-bottom"><span id="aim-time">—</span><span id="aim-shot-state">等待首发</span></div></div><div class="path-controls aim-controls"><button class="icon-button" id="play-aim" type="button" aria-label="播放准星轨迹" aria-pressed="false" ${selected.points.length<2?'disabled':''}>▶</button><input id="aim-scrubber" type="range" min="0" max="${Math.max(0,selected.points.length-1)}" value="${Math.min(state.aimPoint,selected.points.length-1)}" step="1" aria-label="准星轨迹时间"><label class="playback-speed"><select id="aim-speed" aria-label="轨迹播放速度">${[.1,.25,.5,1,2].map(speed=>`<option value="${speed}" ${speed===state.aimSpeed?'selected':''}>${speed}×</option>`).join('')}</select></label></div><div class="aim-legend"><span><i style="background:${palette.blue}"></i>准星视角</span><span><i style="background:${palette.orange}"></i>参考对手</span><span><i class="shot-legend"></i>开枪</span><span><i style="background:${palette.mint}"></i>关联伤害</span><span>可见性未判定</span></div></div><aside class="aim-live-panel"><div class="aim-live-header"><span class="micro-label">LIVE OBSERVATIONS</span><strong id="aim-live-phase">首发前</strong></div><div class="aim-live-grid"><div><span>水平角差</span><strong id="aim-live-error">—</strong></div><div><span>已开枪 / 总数</span><strong id="aim-live-shots">0 / ${shots.length}</strong></div><div><span>关联伤害</span><strong id="aim-live-damage">0 HP</strong></div><div><span>开枪速度</span><strong id="aim-live-speed">—</strong></div><div><span>实际命中部位</span><strong id="aim-live-hitgroup">—</strong></div><div><span>目标体态</span><strong id="aim-live-stance">—</strong></div><div><span>目标距离</span><strong id="aim-live-distance">—</strong></div></div><div class="aim-target-list"><span>${selected.reference_auto_nearest?'最近水平角参考':selected.reference_manual?'参考对手':'关联目标'}</span>${selected.targets.length?selected.targets.map((target,i)=>`<strong><i style="background:${[palette.orange,palette.violet,palette.red][i%3]}"></i>${esc(target.name||'未命名玩家')}</strong>`).join(''):'<strong class="muted-text">未关联</strong>'}</div><div class="aim-reference-note">${selected.legacy?'旧版视角记录':'原生画面按需在本机渲染'}</div></aside></div><section id="aim-world-inset" class="aim-world-inset" aria-label="世界位移与战术上下文"></section>`:chartEmpty('当前筛选下没有轨迹片段')}</article>
  ${selected?`<div class="metric-grid four">${metricTile(selected.reference_manual?'参考对手首发角差':'首发水平角差',format(m.first_shot_yaw_error_degrees,2),'°',selected.targets.length?(selected.reference_manual?'手动参考 · 原点方位':'关联目标方位'):'无关联目标',selected.reference_manual?'首发时视角与参考对手原点的水平夹角。':'首发时视角与关联目标原点的水平夹角。','orange')}${metricTile('定位路径',format(m.acquisition_path_degrees,2),'°','首发前视角路径','首发前连续视角角变化的总长度。','blue')}${metricTile('额外转向',format(m.excess_path_degrees,2),'°',`${format(m.acquisition_net_degrees,2)}° 净转角`,'定位路径减去起点至终点的直接转角。','violet')}${metricTile('射击视角离散',format(m.fire_stability_degrees,2),'°','开枪期间视角离散','射击时段准星视角的离散程度。')}</div><div class="analytics-grid two"><article class="card">${sectionTitle('逐发记录',`<span class="micro-label">${shots.length} SHOTS</span>`)}<div class="aim-shot-list">${shots.map(shot=>`<button type="button" class="aim-shot-row ${shot.hit?'hit':''}" data-aim-tick="${shot.tick}"><b>${shot.shot_index}</b><time>${format((shot.tick-selected.tick)/(selected.tickrate||64)*1000)} ms</time><span>${shot.hit===true?(aimHitLabel(selected,shot)||'关联伤害'):shot.hit===false?'未关联伤害':'伤害未采集'}</span><strong>${number(shot.damage)!==null?`${format(shot.damage)} HP`:'—'}</strong></button>`).join('')}</div></article><article class="card aim-practice">${sectionTitle('练习重点',tag('当前片段','blue'))}${aimPractice(selected).map((step,i)=>`<div class="aim-practice-step"><b>0${i+1}</b><div><strong>${esc(step.title)}</strong><p>${esc(step.text)}</p></div></div>`).join('')}</article></div>`:''}`;
}
function aimPointAt(points,tick){let found=null;for(const point of points){if(point.tick>tick)break;found=point;}return found;}
function aimPath(points,x,y,until=Infinity){let drawing=false;return points.filter(point=>point.tick<=until).map(point=>{if(number(point.yaw_delta_degrees)===null||number(point.pitch_delta_degrees)===null){drawing=false;return '';}const command=drawing?'L':'M';drawing=true;return `${command}${x(point.yaw_delta_degrees)},${y(point.pitch_delta_degrees)}`;}).join(' ');}
function updateAimAnglePlot(window,point){
  const points=window.points;
  const valid=points.filter(point=>number(point.yaw_delta_degrees)!==null&&number(point.pitch_delta_degrees)!==null),all=[...valid,...window.targets.flatMap(target=>target.points.filter(point=>number(point.yaw_delta_degrees)!==null&&number(point.pitch_delta_degrees)!==null))],extent=Math.max(2,...all.flatMap(point=>[Math.abs(point.yaw_delta_degrees),Math.abs(point.pitch_delta_degrees)]))*1.18,w=800,h=520,cx=400,cy=260,scale=205/extent,x=value=>cx+value*scale,y=value=>cy+value*scale;
  const grid=[-.8,-.4,0,.4,.8].map(f=>`<line x1="50" x2="750" y1="${y(extent*f)}" y2="${y(extent*f)}" stroke="#243b50" stroke-opacity="${f===0?.9:.4}"/><line x1="${x(extent*f)}" x2="${x(extent*f)}" y1="40" y2="480" stroke="#243b50" stroke-opacity="${f===0?.9:.4}"/><text x="${x(extent*f)}" y="501" fill="#66849b" font-size="12" text-anchor="middle">${format(extent*f,1)}°</text><text x="38" y="${y(extent*f)+4}" fill="#66849b" font-size="12" text-anchor="end">${format(extent*f,1)}°</text>`).join('');
  const targetLayer=window.targets.map((target,i)=>{const color=[palette.orange,palette.violet,palette.red][i%3],current=aimPointAt(target.points,point.tick),visible=current&&number(current.yaw_delta_degrees)!==null&&number(current.pitch_delta_degrees)!==null;return `<path d="${aimPath(target.points,x,y)}" fill="none" stroke="${color}" stroke-width="1.5" stroke-opacity=".12" stroke-dasharray="5 6"/><path d="${aimPath(target.points,x,y,point.tick)}" fill="none" stroke="${color}" stroke-width="2.7" stroke-opacity=".8"/>${visible?`<circle cx="${x(current.yaw_delta_degrees)}" cy="${y(current.pitch_delta_degrees)}" r="14" fill="${color}" fill-opacity=".035" stroke="${color}" stroke-opacity=".3" stroke-dasharray="4 5"/><path d="M${x(current.yaw_delta_degrees)-6},${y(current.pitch_delta_degrees)}L${x(current.yaw_delta_degrees)},${y(current.pitch_delta_degrees)-6}L${x(current.yaw_delta_degrees)+6},${y(current.pitch_delta_degrees)}L${x(current.yaw_delta_degrees)},${y(current.pitch_delta_degrees)+6}Z" fill="${color}"/><text x="${x(current.yaw_delta_degrees)+12}" y="${y(current.pitch_delta_degrees)-12}" fill="${color}" font-size="13">${esc(target.name||`目标${i+1}`)}</text>`:''}`;}).join('');
  const fired=window.shot_markers.filter(shot=>shot.tick<=point.tick),shotLayer=window.shot_markers.map(shot=>{const at=aimPointAt(points,shot.tick);if(!at||number(at.yaw_delta_degrees)===null||number(at.pitch_delta_degrees)===null)return '';const color=shot.hit?palette.mint:'#dce8f2',past=shot.tick<=point.tick;return `<g opacity="${past?1:.2}"><circle cx="${x(at.yaw_delta_degrees)}" cy="${y(at.pitch_delta_degrees)}" r="${shot.hit?7:5}" fill="#0b1927" stroke="${color}" stroke-width="2"/><text x="${x(at.yaw_delta_degrees)+8}" y="${y(at.pitch_delta_degrees)-7}" fill="${color}" font-size="11">${shot.shot_index}</text></g>`;}).join('');
  const px=x(point.yaw_delta_degrees),py=y(point.pitch_delta_degrees),own=number(point.yaw_delta_degrees)!==null&&number(point.pitch_delta_degrees)!==null?`<g class="aim-crosshair" stroke="${palette.blue}" stroke-width="2.3"><path d="M${px-13},${py}H${px-5}M${px+5},${py}H${px+13}M${px},${py-13}V${py-5}M${px},${py+5}V${py+13}"/><circle cx="${px}" cy="${py}" r="2" fill="${palette.blue}" stroke="none"/></g>`:'';
  $('#aim-svg').innerHTML=`<svg viewBox="0 0 ${w} ${h}" aria-label="准星视角与关联目标方位轨迹，横纵轴单位为角度" role="img"><defs><radialGradient id="aim-glow"><stop stop-color="#183445" stop-opacity=".5"/><stop offset="1" stop-color="#091521" stop-opacity="0"/></radialGradient></defs><rect width="800" height="520" fill="url(#aim-glow)"/>${grid}<circle cx="${cx}" cy="${cy}" r="4" fill="none" stroke="#60768a"/><path d="${aimPath(points,x,y)}" fill="none" stroke="${palette.blue}" stroke-width="1.8" stroke-opacity=".15"/><path d="${aimPath(points,x,y,point.tick)}" fill="none" stroke="${palette.blue}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>${targetLayer}${shotLayer}${own}</svg>`;
}
const aimHitgroups={1:'头部',2:'胸部',3:'腹部',4:'左臂',5:'右臂',6:'左腿',7:'右腿',8:'颈部',10:'装备',head:'头部',chest:'胸部',stomach:'腹部',left_arm:'左臂',right_arm:'右臂',left_leg:'左腿',right_leg:'右腿',neck:'颈部',gear:'装备'};
function aimUnpack(row,fields){return Array.isArray(row)?Object.fromEntries(fields.map((field,index)=>[field,row[index]])):row;}
function aimRecordAt(rows,fields,tick){let found=null;for(const row of rows||[]){const value=aimUnpack(row,fields);if(value.tick>tick)break;found=value;}return found;}
function aimHits(window,shot,targetIndex=null){return (window.hit_details||[]).filter(hit=>(hit.shot_tick??hit.tick)===shot?.tick&&(targetIndex===null||hit.target_index===targetIndex));}
function aimHitLabel(window,shot,until=Infinity){const hits=aimHits(window,shot).filter(hit=>hit.tick<=until),groups=[...new Set(hits.map(hit=>aimHitgroups[hit.hitgroup]).filter(Boolean))];return groups.length?groups.join(' / '):!Array.isArray(window.hit_details)&&Array.isArray(shot?.hitgroups)?[...new Set(shot.hitgroups.map(group=>aimHitgroups[group]).filter(Boolean))].join(' / '):'';}
function aimPoseAt(target,tick){return target&&aimRecordAt(target.body_frames,target.pose_fields||['tick','duck_amount','body_yaw_degrees','eye_pitch_degrees','is_airborne'],tick);}
function updateAimFrame(window=selectedAimWindow(),fromNativePlayback=false){
  if(!window||!$('#aim-svg')||needsMatchDetail(window.match_id))return;
  refreshAimViewControls(window);requestAimNativeAvailability(window);
  if(window.trajectory_source&&!aimTrajectoryCache.has(window.trajectory_source)){const error=aimTrajectoryErrors.get(window.trajectory_source);$('#aim-svg').innerHTML=`<div class="replay-loading" role="status">${error?'':'<div class="spinner"></div>'}<strong>${error?esc(error):'载入定位轨迹'}</strong>${error?'<button type="button" class="button button-quiet" data-retry-aim>重试读取</button>':''}</div>`;$('#aim-geometry-label').textContent=error?'暂不可用':'读取完整轨迹…';if(!error)requestAimTrajectory(window);return;}
  const points=window.points,index=Math.min(Math.max(0,state.aimPoint),points.length-1),point=points[index];if(!point){$('#aim-svg').innerHTML=chartEmpty('当前片段没有视角帧');return;}state.aimPoint=index;
  const fired=window.shot_markers.filter(shot=>shot.tick<=point.tick),latest=fired.at(-1),nativeMode=state.aimView==='native';
  $('#aim-stage').classList.toggle('aim-native-mode',nativeMode);$('.aim-controls').hidden=nativeMode;$('.aim-legend').hidden=nativeMode;
  if(nativeMode){
    const key=nativeClipKey(window);if(!nativeController||nativeKey!==key||!$('#aim-native-host')){
      nativeController?.destroy();$('#aim-svg').innerHTML='<div id="aim-native-host"></div>';nativeKey=key;
      nativeController=mountNativeRender($('#aim-native-host'),{clip:window,rows:aimWindows(labContext(currentScope())),getSpeed:()=>state.aimSpeed,onReady:()=>aimNativeAvailability.set(key,true),onTick:tick=>{if(nativeKey!==key)return;let next=0;while(next+1<window.points.length&&window.points[next+1].tick<=tick)next++;state.aimPoint=next;updateAimFrame(window,true);}});
    }if(!fromNativePlayback)nativeController.seek(point.tick);
  }else{nativeController?.destroy();nativeController=null;nativeKey=null;updateAimAnglePlot(window,point);}
  const target=window.targets[0],targetPoint=target&&aimPointAt(target.points,point.tick),error=number(targetPoint?.yaw_delta_degrees)!==null&&number(point.yaw_delta_degrees)!==null?Math.abs(wrappedAngle(targetPoint.yaw_delta_degrees-point.yaw_delta_degrees)):null,offset=(point.tick-window.tick)/(window.tickrate||64)*1000;
  $('#aim-time').textContent=`${offset>0?'+':''}${format(offset)} ms`;
  $('#aim-view-label').textContent=nativeMode?'NATIVE REPLAY':'VIEW ANGLES';$('#aim-geometry-label').textContent=nativeMode?'原生游戏画面':window.targets.length?'目标原点方位 · °':'准星视角 · °';
  const distance=point&&targetPoint&&[point.x,point.y,point.z,targetPoint.x,targetPoint.y,targetPoint.z].every(value=>number(value)!==null)?Math.hypot(point.x-targetPoint.x,point.y-targetPoint.y,point.z-targetPoint.z):null;
  $('#aim-live-distance').textContent=number(distance)!==null?`${format(distance)} u`:'—';
  $('#aim-shot-state').textContent=fired.length?`第 ${latest.shot_index} 发${aimHitLabel(window,latest,point.tick)?' · '+aimHitLabel(window,latest,point.tick):''}`:'首发前';$('#aim-live-phase').textContent=point.tick<window.tick?'定位阶段':point.tick>window.end_tick?'射击后':'射击阶段';$('#aim-live-error').textContent=number(error)!==null?`${format(error,2)}°`:'—';$('#aim-live-shots').textContent=`${fired.length} / ${window.shot_markers.length}`;$('#aim-live-damage').textContent=`${format(Array.isArray(window.hit_details)?sum(window.hit_details.filter(hit=>hit.tick<=point.tick),'damage'):sum(fired,'damage'))} HP`;$('#aim-live-speed').textContent=number(latest?.speed)!==null?`${format(latest.speed,1)} u/s`:'—';$('#aim-live-hitgroup').textContent=latest?(aimHitLabel(window,latest,point.tick)||'未关联'):'—';const pose=aimPoseAt(window.targets[0],point.tick);$('#aim-live-stance').textContent=pose?.is_airborne===true?'空中':number(pose?.duck_amount)===null?'未采集':pose.duck_amount>.65?'蹲姿':pose.duck_amount>.1?'蹲起中':'站姿';$('#aim-scrubber').value=String(index);$('#aim-scrubber').setAttribute('aria-valuetext',`相对首发 ${format(offset)} 毫秒，已开枪 ${fired.length} 发`);$$('[data-aim-tick]').forEach(button=>button.classList.toggle('active',Number(button.dataset.aimTick)===(latest?.tick)));
  updateAimWorld(window,point);
}

function refreshAimWorldForReplay(item){
  if(state.view!=='mechanics'||state.labTab!=='playback')return;const clip=selectedAimWindow(),match=clip&&matchOverlay(indexedMatch(clip.match_id)),round=match?.rounds.find(row=>row.round_number===clip.round_number);
  if(replayRound(match,round)!==item)return;const point=clip.points[Math.min(state.aimPoint,clip.points.length-1)];if(point)updateAimWorld(clip,point);
}
function updateAimWorld(window,point){
  const container=$('#aim-world-inset');if(!container)return;
  const valid=point=>number(point?.x)!==null&&number(point?.y)!==null,world=window.points.filter(valid),match=matchOverlay(indexedMatch(window.match_id)||{map_name:window.map_name}),round=match.rounds?.find(row=>row.round_number===window.round_number),item=replayRound(match,round),rate=window.tickrate||64;
  if(!world.length){container.innerHTML='';return;}
  if(item){requestReplayDecode(match,round);requestReplayShots(match,round);}
  const frames=cachedFrames(item),at=frames.length?frameIndexAtOrBefore(frames,point.tick):-1,frame=frames[at],fields=replayFields(match),fresh=frame&&point.tick>=frame[0]&&point.tick-frame[0]<=rate*.3;
  const records=fresh?frame[1].map(row=>({index:row[fields.player_index],x:row[fields.x],y:row[fields.y],z:row[fields.z],yaw:row[fields.yaw],alive:row[fields.alive]===1||row[fields.alive]===true,team:row[fields.team],health:number(row[fields.health])})).filter(valid):[];
  const all=[...world,...window.targets.flatMap(target=>target.points.filter(valid)),...records],radar=radarMaps[match.map_name],minX=Math.min(...all.map(p=>p.x)),maxX=Math.max(...all.map(p=>p.x)),minY=Math.min(...all.map(p=>p.y)),maxY=Math.max(...all.map(p=>p.y)),scale=Math.min(900/Math.max(100,maxX-minX),900/Math.max(100,maxY-minY)),x=value=>radar?(value-radar.x)/radar.scale:512+(value-(minX+maxX)/2)*scale,y=value=>radar?(radar.y-value)/radar.scale:512-(value-(minY+maxY)/2)*scale,onMap=p=>valid(p)&&x(p.x)>=0&&x(p.x)<=1024&&y(p.y)>=0&&y(p.y)<=1024;
  const ownId=String(state.data?.profile?.steamid64||match.player?.steamid||''),ownIndex=match.replay?.players?.find(player=>String(player.steamid)===ownId)?.index;
  const renderFloor=level=>{
    const atLevel=p=>radarPointOnLevel(match,p,level),paths=[{points:window.points,color:palette.blue},...window.targets.map((target,i)=>({points:target.points,color:[palette.orange,palette.violet,palette.red][i%3]}))].map(row=>`<path d="${radarSegmentPath(match,row.points.filter(p=>p.tick<=point.tick),level,x,y)}" fill="none" stroke="${row.color}" stroke-width="5" stroke-linecap="round"/>`).join('');
    const markers=records.filter(player=>player.index!==ownIndex&&onMap(player)&&atLevel(player)).map(player=>{const color=player.team===3?palette.blue:palette.orange;return `<g opacity="${player.alive?'.85':'.35'}"><title>${esc(replayName(match,player.index))}${player.health===null?'':` · ${format(player.health)} HP`}</title><circle cx="${x(player.x)}" cy="${y(player.y)}" r="12" fill="${color}" stroke="#0a1622" stroke-width="2"/>${player.alive&&number(player.yaw)!==null?`<path d="M${x(player.x)+12},${y(player.y)-6}L${x(player.x)+31},${y(player.y)}L${x(player.x)+12},${y(player.y)+6}Z" fill="${color}" transform="rotate(${-player.yaw},${x(player.x)},${y(player.y)})"/>`:''}<text x="${x(player.x)}" y="${y(player.y)+5}" fill="#07121c" font-size="14" text-anchor="middle">${player.index+1}</text></g>`;}).join('');
    const selected=[{point,color:palette.blue,label:'本人'},...window.targets.map((target,i)=>({point:aimPointAt(target.points,point.tick),color:[palette.orange,palette.violet,palette.red][i%3],label:target.name||'参考对手'}))].filter(row=>onMap(row.point)&&atLevel(row.point)).map(row=>`<g><circle cx="${x(row.point.x)}" cy="${y(row.point.y)}" r="17" fill="${row.color}" stroke="#e6f3fa" stroke-width="3"/><text x="${x(row.point.x)}" y="${y(row.point.y)-25}" fill="${row.color}" font-size="20" text-anchor="middle" paint-order="stroke" stroke="#07121c" stroke-width="5">${esc(row.label)}</text></g>`).join('');
    const base=radar?`<image href="/assets/radars/${esc(radarImageName(match,level))}.png" width="1024" height="1024" opacity=".78"/>`:'<rect width="1024" height="1024" fill="#0a1622"/>';
    const tactical=item?renderTacticalLayer(match,item,point.tick,rate,x,y,onMap,level,records)+radarShotLayer(match,item,point.tick,rate,x,y,level,records):'';
    return `<svg viewBox="0 0 1024 1024" role="img" aria-label="${esc(mapName(match.map_name))} ${radarLevels(match).length>1?radarLevelLabel(level):''}世界位移、道具与 C4"><defs><radialGradient id="aim-smoke-${level}"><stop stop-color="#b6c8d9" stop-opacity=".27"/><stop offset="1" stop-color="#a7bfd1" stop-opacity=".04"/></radialGradient><radialGradient id="aim-fire-${level}"><stop stop-color="#f6a66a" stop-opacity=".4"/><stop offset="1" stop-color="#df6e3d" stop-opacity=".02"/></radialGradient><radialGradient id="aim-blast-${level}"><stop stop-color="#ffd4a4" stop-opacity=".2"/><stop offset="1" stop-color="#efbd89" stop-opacity=".02"/></radialGradient><clipPath id="aim-map-${level}"><rect width="1024" height="1024"/></clipPath></defs>${base}<g clip-path="url(#aim-map-${level})">${tactical.replaceAll('utility-smoke-fill',`aim-smoke-${level}`).replaceAll('utility-fire-fill',`aim-fire-${level}`).replaceAll('utility-blast-fill',`aim-blast-${level}`)}${paths}${markers}${selected}</g></svg>`;
  };
  const observed=item?.tactical,loading=item&&!frames.length&&!replayErrors.has(item),error=item&&replayErrors.get(item);
  container.innerHTML=`<div class="aim-world-heading"><strong>世界位移 · 战术雷达</strong><button type="button" class="text-button" data-aim-open-replay>在战术回放中查看 ↗</button></div><div class="aim-world-layout"><div class="aim-world-map">${radarPanels(match,renderFloor,records)}</div><div class="aim-world-context"><span>${esc(mapName(match.map_name))} · R${window.round_number} · Tick ${format(point.tick)}</span><p><i style="background:${palette.blue}"></i>本人轨迹 <i style="background:${palette.orange}"></i>参考对手</p><p>${observed?'同回合道具 / C4 事件 · 范围为示意':'当前回合道具未采集'}</p><p>${loading?'正在载入全员位置…':error?'全员位置暂不可用':fresh?`${records.length} 名玩家位置观测`:'当前时刻无全员位置观测'}</p>${radar?'':'<p>地图底图未提供</p>'}</div></div>`;
}

function stopAimPlayback(){nativeController?.pause();state.aimPlaying=false;if(state.aimTimer!==null)cancelAnimationFrame(state.aimTimer);state.aimTimer=null;const button=$('#play-aim');if(button){button.textContent='▶';button.setAttribute('aria-label','播放准星轨迹');button.setAttribute('aria-pressed','false');}}
function startAimPlayback(){
  stopPlayback();const window=selectedAimWindow();if(!window||window.points.length<2)return;rememberAimView(window,'angles');if(state.aimPoint>=window.points.length-1)state.aimPoint=0;const initial=window.points[state.aimPoint].tick,started=performance.now(),key=`${window.match_id}:${window.burst_id}`,button=$('#play-aim');state.aimPlaying=true;if(button){button.textContent='Ⅱ';button.setAttribute('aria-label','暂停准星轨迹');button.setAttribute('aria-pressed','true');}
  const animate=now=>{if(!state.aimPlaying)return;if(state.view!=='mechanics'||state.labTab!=='playback'){stopAimPlayback();return;}const target=initial+(now-started)/1000*(window.tickrate||64)*state.aimSpeed;let next=state.aimPoint;while(next+1<window.points.length&&window.points[next+1].tick<=target)next++;if(next!==state.aimPoint){state.aimPoint=next;updateAimFrame(window);}if(target>=window.points.at(-1).tick){stopAimPlayback();return;}state.aimTimer=requestAnimationFrame(animate);};state.aimTimer=requestAnimationFrame(animate);
}

function weaponGlyph(weapon){return `<svg class="weapon-glyph" viewBox="0 0 48 20" aria-hidden="true" fill="currentColor">${utilityWeapons.has(weapon)?'<circle cx="22" cy="11" r="6"/><path d="M20 1h6v5h-6zM26 2h6v2h-6z"/>':'<path d="M4 8h7l4-3h20v2h10v2H34l-4 3h-8l-1 6h-5l-1-6h-4l-6 5H2zM23 4h7v2h-7z"/>'}</svg>`;}
function empty(reason) {
  const overviewPage=state.view==='overview';
  const title=overviewPage?t('No rounds to display','还没有可展示的回合'):'还没有可展示的回合';
  const message=reason??(overviewPage?t('No processed demos match these filters.','当前筛选下没有已完成的 Demo。'):'当前筛选下没有已完成的 Demo。');
  const action=overviewPage?t('Reset filters','重置筛选'):'重置筛选';
  return `<div class="empty-state"><div class="empty-icon">⌖</div><h2>${title}</h2><p>${esc(message)}</p><button class="button button-primary" data-action="reset" type="button">${action}</button></div>`;
}
function normalizeMatch(match){return {...match,match_time_verified:match.match_time_verified??match.provenance?.match_time_verified??false,rounds:match.rounds.map(round=>({...round,positions:Array.isArray(round.positions)?round.positions:[],events:Array.isArray(round.events)?round.events:Array.isArray(round.analysis?.timeline)?round.analysis.timeline:[]}))};}
function normalizeData(payload) {
  const data=payload.dashboard||payload.data||payload;
  if(!data||!Array.isArray(data.matches)) throw new Error(t('The dashboard data is incomplete. Refresh the page to retry.','分析数据格式不完整，请刷新重试。'));
  return {...data,matches:data.matches.filter(match=>match&&Array.isArray(match.rounds)&&match.match_id).map(normalizeMatch).sort((a,b)=>(new Date(b.match_started_at||b.parsed_at).getTime()||0)-(new Date(a.match_started_at||a.parsed_at).getTime()||0))};
}
async function loadData() {
  if(state.refreshing) return;
  state.refreshing=true;
  const syncButton=$('#refresh-button'),syncLabel=$('[data-sync-label]',syncButton);
  syncButton.disabled=true;
  syncButton.dataset.syncState='loading_snapshot';
  syncButton.setAttribute('aria-busy','true');
  if(syncLabel)syncLabel.textContent=t('Loading data','正在读取数据');
  $('#notice').hidden=true;
  if(!state.data){$('#loading').hidden=false;$('#fatal-error').hidden=true;}
  fetchController=new AbortController();
  const timeout=setTimeout(()=>fetchController.abort(),30000);
  try {
    const response=await fetch('/api/dashboard?view=workspace',{headers:{Accept:'application/json'},credentials:'same-origin',cache:'no-store',signal:fetchController.signal});
    if(!response.ok) throw new Error(response.status===401||response.status===403?t('Sign in to your private workspace to view match data.','请先登录此私人空间，再读取你的比赛数据。'):response.status===503?t('The service is temporarily unavailable. Try again later.','服务暂时不可用，请稍后重试。'):t(`Could not load match data (HTTP ${response.status}). Try again later.`,`读取分析数据失败（${response.status}），请稍后重试。`));
    const payload=await response.json(),snapshot=payload.dashboard||payload.data||payload,data=normalizeData(snapshot);cancelMatchDetail();cancelStatistics();statisticsCache.clear();statisticsError=null;cancelReplayDecode();cancelAimDecode();stopPlayback();rawDashboardSnapshot=snapshot;state.data=data;matchDetailErrors.clear();const detailKeys=new Set(data.matches.map(match=>detailKey(match.detail_ref)));for(const key of matchDetailCache.keys())if(!detailKeys.has(key))matchDetailCache.delete(key);
    $('#loading').hidden=true;$('#fatal-error').hidden=true;$('#dashboard').hidden=false;
    const playerName=state.data.profile?.name||state.data.matches[0]?.player?.name;
    $('#player-name').textContent=playerName||t('My CS2 profile','我的 CS2 档案');
    const initials=String(playerName??'').match(/[\p{L}\p{N}]+/gu)?.slice(0,2).map(part=>[...part][0]).join('');
    $('#player-avatar').textContent=initials?.toLocaleUpperCase(locale)||'CS';
    const oldMap=state.map;
    $('#map-filter').innerHTML='<option value="all">'+t('All maps','全部地图')+'</option>'+[...new Set(state.data.matches.map(match=>match.map_name))].sort().map(map=>`<option value="${esc(map)}">${esc(mapName(map))}</option>`).join('');
    state.map=[...$('#map-filter').options].some(option=>option.value===oldMap)?oldMap:'all';$('#map-filter').value=state.map;
    const updated=state.data.generated_at||state.data.source?.latest_parse_at;
    $('#updated-label').textContent=updated?t(`Updated ${date(updated)}`,`更新 ${date(updated)}`):t('Match data loaded','已读取现有分析数据');
    const stale=state.data.sync?.stale||payloadStale(state.data);
    if(state.data.coverage?.bootstrap_summary_only)showNotice(t('Showing summary data. Detailed replays are temporarily unavailable.','当前显示汇总数据，详细回放暂不可用'));
    else if(stale) showNotice(t('Showing the last successfully synced data.','当前为最近一次成功更新的数据'));
    ensureSelection();render();
  } catch(error) {
    const message=error.name==='AbortError'?t('The connection timed out. Try again later.','连接超时，请稍后重试。'):error.message||t('Could not connect to the analysis service.','暂时无法连接分析服务。');
    if(state.data){showNotice(t(`${message} Previously loaded data is still available.`,`${message} 已保留当前已加载的数据。`),'error');} else {$('#loading').hidden=true;$('#fatal-error').hidden=false;$('#fatal-error-message').textContent=message;}
  } finally {
    clearTimeout(timeout);state.refreshing=false;
    if(syncController)syncController.repaint();
    else {
      syncButton.disabled=false;syncButton.dataset.syncState='idle';syncButton.removeAttribute('aria-busy');
      if(syncLabel)syncLabel.textContent=t('Sync demos','同步 Demo');
    }
  }
}
function payloadStale(data){return data.source?.stale===true;}
function showNotice(message,tone=''){const notice=$('#notice');notice.className=`notice ${tone}`;notice.textContent=message;notice.hidden=false;}
function stopPlayback(){stopAimPlayback();state.playing=false;if(state.timer!==null&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(state.timer);clearInterval(state.timer);state.timer=null;const button=$('#play-path');if(button){button.textContent='▶';button.setAttribute('aria-label','播放回合回放');button.setAttribute('aria-pressed','false');}}
function cancelReplayDecode(){if(replayDecode){replayDecode.controller.abort();replayDecode=null;}if(replayShotDecode){replayShotDecode.controller.abort();replayShotDecode=null;}}
function cancelAimDecode(){if(aimTrajectoryDecode){aimTrajectoryDecode.controller.abort();aimTrajectoryDecode=null;}}
function watchSyncProgress(){syncController?.watch?.(state.view==='sources'&&!document.hidden);}
function navigate(view, focus=false){if(!Object.hasOwn(titles,view))view='overview';if(view!==state.view)coachSectionFocus=null;if(view==='coach'&&state.view!=='coach'&&state.data)coachContext=analysisContext();stopPlayback();if(view!=='replay'){cancelReplayDecode();coachReplayTarget=null;}if(view!=='mechanics'){cancelAimDecode();coachEvidenceTarget=null;}state.view=view;const [title,subtitle,kicker]=titles[view];$('#breadcrumb-view').textContent=title;$('#page-title').textContent=title;$('#page-kicker').textContent=kicker;$('#page-subtitle').textContent=subtitle;$$('[data-view]').forEach(link=>{const active=link.dataset.view===view;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});$$('.view-section').forEach(section=>section.hidden=section.id!==`view-${view}`);if(state.data)render();watchSyncProgress();if(focus)$('#main').focus({preventScroll:true});}
function render(){
  if(!state.data)return;
  coachSurfaceController?.destroy();coachSurfaceController=null;coachSurfaceHost?.remove();coachSurfaceHost=null;
  nativeController?.destroy();nativeController=null;nativeKey=null;
  const statisticsMatches=statisticsScopeMatches(),requiresStatistics=['mechanics','players'].includes(state.view)||state.view==='sources'&&showSourceCoverage;
  if(state.view!=='players'&&playersController){playersController.destroy();playersController=null;}
  if(requiresStatistics)requestStatistics(statisticsMatches);else{cancelStatistics();const wanted=new Set(statisticsMatches.map(match=>detailKey(match.statistics_ref)));for(const key of statisticsCache.keys())if(!wanted.has(key))statisticsCache.delete(key);}
  $('#sidebar-matches').textContent=String(state.data.matches.length);const roundCount=state.data.matches.reduce((n,m)=>n+m.rounds.length,0);$('#sidebar-rounds').textContent=t(`${roundCount} ${roundCount===1?'round':'rounds'}`,`${roundCount} 回合`);
  if(requiresStatistics&&!statisticsReady(statisticsMatches)){stopPlayback();cancelMatchDetail();if(playersController){playersController.destroy();playersController=null;}$$('.view-section').forEach(section=>{section.hidden=section.id!==`view-${state.view}`;if(!section.hidden)section.innerHTML=state.view==='sources'?sourcesView(false):statisticsState(statisticsMatches);});return;}
  const focused=document.activeElement,focusId=focused?.id,burstKind=focused?.dataset?.burstKind;stopPlayback();ensureSelection();const scope=currentScope();applyCoachEvidenceTarget(scope);const detailId=desiredDetailMatchId(scope);if(matchDetailRequest?.id!==detailId)cancelMatchDetail();if(detailId)requestMatchDetail(detailId);const views={overview,matches:matchView,mechanics:mechanicsView,replay:replayView,sources:sourcesView};$$('.view-section').forEach(section=>{const active=section.id===`view-${state.view}`;section.hidden=!active;if(['view-players','view-coach'].includes(section.id))return;section.innerHTML=active?views[state.view](scope):'';});if(state.view==='players')renderPlayersView();if(state.view==='coach')renderCoachView();else renderCoachSurface();if(state.view==='replay'&&!needsMatchDetail(detailId))updatePath();if(state.view==='mechanics'&&state.labTab==='playback'&&!needsMatchDetail(detailId))updateAimFrame();if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});else if(burstKind)document.querySelector('[data-burst-kind="'+burstKind+'"]')?.focus({preventScroll:true});
}
function applyCoachEvidenceTarget(scope){
  const target=coachEvidenceTarget;if(!target)return;
  if(state.view!=='mechanics'||state.selectedId!==target.match_id){coachEvidenceTarget=null;return;}
  if(state.view!=='mechanics'||state.selectedId!==target.match_id){coachEvidenceTarget=null;return;}
  const rows=aimWindows(labContext(scope)),index=rows.findIndex(row=>row.match_id===target.match_id&&(!target.round_number||row.round_number===target.round_number)&&(!target.clip_id||row.burst_id===target.clip_id));
  if(index>=0){state.aimIndex=index;state.aimPoint=0;if(target.display==='native')rememberAimView(rows[index],'native');if(!needsMatchDetail(target.match_id))coachEvidenceTarget=null;}
  else if(!needsMatchDetail(target.match_id)){coachEvidenceTarget=null;showNotice('当前数据版本中未找到引用片段，请在任务记录中查看原始依据。','warn');}
}
function openCoachEvidence(evidence){
    if(!evidence.match_id||!indexedMatch(evidence.match_id))return;
    const scoped=filteredMatches().find(match=>match.match_id===evidence.match_id);
    if(!scoped||evidence.round_number&&!scoped.filteredRounds.some(round=>round.round_number===evidence.round_number))resetFilters();
    const native=['aim','native_captures','native_frames'].includes(evidence.resource)||evidence.view==='mechanics',replay=['replay_frames','shots','bullet_impacts','grenades','effects','bomb','damage_events'].includes(evidence.resource);
    if(native){state.labTab='playback';state.labScope='match';state.labWeapon='all';state.aimOutcome='all';state.aimView=['native_captures','native_frames'].includes(evidence.resource)?'native':'angles';coachEvidenceTarget={match_id:evidence.match_id,round_number:evidence.round_number,display:evidence.open_native||['native_captures','native_frames'].includes(evidence.resource)?'native':null,clip_id:evidence.query?.clip_id??/^match:[a-f0-9]{24}:r\d+:aim:(.+)$/.exec(evidence.id??'')?.[1]};}
    const tick=evidence.query?.tick_from;
    if(replay&&Number.isSafeInteger(tick)&&tick>=0&&tick<=1e9)coachReplayTarget={match_id:evidence.match_id,round_number:evidence.round_number,tick};
    selectMatch(evidence.match_id,native?'mechanics':replay?'replay':'matches');
    if(evidence.round_number)selectRound(evidence.round_number);
    if(native)render();
}
function coachAction(action,target){
  if(action.kind==='open_sync'){location.hash='sources';navigate('sources',true);return;}
  if(['open_evidence','request_render'].includes(action.kind)&&target){openCoachEvidence(action.kind==='request_render'?{...target,view:'mechanics',open_native:true}:target);return;}
  if(['open_match','open_round','open_aim','open_replay'].includes(action.kind)&&target){openCoachEvidence({...target,resource:action.kind==='open_aim'?'aim':action.kind==='open_replay'?'replay_frames':action.kind==='open_round'?'round':'match'});return;}
  if(action.kind!=='focus_data'||!target||!['matches','replay','mechanics','players'].includes(target.view))return;
  const match=target.match_id&&indexedMatch(target.match_id);if(target.match_id&&!match)return;
  if(target.view==='players'){
    if(typeof target.player_id!=='string'||!/^\d{17}$/.test(target.player_id))return;
    playersSelection={...playersSelection,steamid:target.player_id,tab:'directory'};if(match)state.selectedId=match.match_id;location.hash='players';navigate('players',true);return;
  }
  if(!match)return;
  const evidence={resource:target.view==='mechanics'?'aim':target.view==='replay'?'replay_frames':'round',match_id:match.match_id,view:target.view,...(Number.isInteger(target.round_number)&&target.round_number>=1&&target.round_number<=100?{round_number:target.round_number}:{}),...(typeof target.clip_id==='string'&&target.clip_id.length<=100?{query:{clip_id:target.clip_id}}:{})};
  if(target.view==='replay'&&Number.isSafeInteger(target.tick)&&target.tick>=0&&target.tick<=1e9)coachReplayTarget={match_id:match.match_id,round_number:evidence.round_number,tick:target.tick};
  openCoachEvidence(evidence);
}
function ensureCoachSession(){
  if(!coachSession)coachSession=createCoachSession({onEvidence:openCoachEvidence,onAction:coachAction});
  coachSession.setSource?.(coachSource());return coachSession;
}
function coachSource(){return {source_revision:rawDashboardSnapshot?.delivery?.source_revision??rawDashboardSnapshot?._cs2_storage?.source_revision??state.data?.delivery?.source_revision??null,generated_at:rawDashboardSnapshot?.generated_at??state.data?.generated_at??null,content_sha256:rawDashboardSnapshot?.delivery?.content_sha256??state.data?.delivery?.content_sha256??null};}
function renderCoachSurface(){
  if(state.view==='coach'||!state.data)return;
  const section=$('#view-'+state.view);if(!section)return;
  coachSurfaceController?.destroy();coachSurfaceHost?.remove();
  coachSurfaceHost=document.createElement('section');coachSurfaceHost.className='coach-drawer-host';coachSurfaceHost.setAttribute('data-coach-surface-host','');
  section.appendChild(coachSurfaceHost);
  coachSurfaceController=mountCoachSurface(coachSurfaceHost,{session:ensureCoachSession(),view:state.view,getContext:analysisContext,onEvidence:openCoachEvidence,onAction:coachAction,expanded:coachSurfaceExpanded,onExpandedChange:value=>{coachSurfaceExpanded=value;}});
}
function runCoachSection(title){
  if(typeof title!=='string'||!title.trim()||title.length>120||!state.data)return;
  coachSectionFocus={view:state.view,title};coachSurfaceExpanded=true;renderCoachSurface();coachSurfaceController?.open?.();
  const context=analysisContext(),mode=state.view==='mechanics'?'aim_lab':state.view==='players'?'teamwork':['matches','replay'].includes(state.view)?'match_review':/训练|复测/.test(title)?'training':'diagnose';
  ensureCoachSession().run({question:`分析「${title}」区块当前筛选与选择的数据，给出有证据的针对性建议。适合时生成可交互的示意、图表或参数实验，帮助我理解与操作。`,context,mode});
}
function decoratePlayersCoachSections(){
  const section=$('#view-players');if(!section)return;
  for(const heading of section.querySelectorAll('.pl-card-title h2,.pl-card-title h3')){const parent=heading.parentElement;if(parent.querySelector('[data-coach-section]'))continue;const button=document.createElement('button');button.type='button';button.className='coach-section-trigger';button.dataset.coachSection=heading.textContent.slice(0,120);button.textContent='Agent 分析 ↗';parent.appendChild(button);}
}
function renderCoachView(){
  const container=$('#view-coach');if(!container)return;
  if(!coachController)coachController=mountCoach(container,{
    session:ensureCoachSession(),
    getContext:()=>coachContext?{...coachContext,source:coachSource()}:analysisContext(),
    onEvidence:openCoachEvidence,
    onAction:coachAction,
  });
  coachController.update();
}
function renderPlayersView(){
  const container=$('#view-players');if(!container)return;
  if(!playersController)playersController=mountPlayers(container,{
    onStateChange:selection=>{playersSelection=selection;if(selection.matchId&&selection.matchId!==state.selectedId){state.selectedId=selection.matchId;state.roundNumber=null;state.positionIndex=0;}decoratePlayersCoachSections();if(coachSurfaceHost&&!container.contains(coachSurfaceHost))renderCoachSurface();else coachSurfaceController?.update();},
    onMatch:matchId=>{state.selectedId=matchId;state.roundNumber=null;state.positionIndex=0;},
    onReplay:({matchId,roundNumber,steamid})=>{selectMatch(matchId,'replay');if(roundNumber)selectRound(roundNumber);const match=currentMatch();state.radarPlayer=match?.replay?.players?.find(player=>String(player.steamid)===String(steamid))?.index??null;updatePath();}
  });
  playersController.update({...state.data,matches:state.data.matches.map(statisticsOverlay)},{...playersSelection,map:state.map,side:state.side,since:state.since,matchId:state.selectedId});
}
function analysisContext(){
  const match=currentMatch(),round=currentRound(match),clip=state.view==='mechanics'&&state.labTab==='playback'?selectedAimWindow():null,item=replayRound(match,round),frames=cachedFrames(item),point=clip?.points?.[state.aimPoint],lab=state.view==='mechanics'?labContext(currentScope()):null,focus=clip??(state.labTab==='targeting'?lab?.mechanics.targeting.observations[state.targetIndex]:state.labTab==='stopping'?lab?.mechanics.stopping.observations[state.stopIndex]:state.labTab==='spray'?lab?.mechanics.spray.observations[state.sprayIndex]:null),specific=['matches','replay'].includes(state.view)||state.view==='players'&&playersSelection.tab==='match';
  return {view:state.view,section:state.view==='mechanics'?state.labTab:state.view==='players'?playersSelection.tab||'match':state.view==='replay'?'replay':state.view==='sources'?'sources':'performance',...(coachSectionFocus?.view===state.view?{component:coachSectionFocus.title}:{}),source:coachSource(),filters:{map:state.map,side:state.side,since:state.since||null},match_id:focus?.match_id??(specific||state.view==='mechanics'&&state.labScope==='match'?match?.match_id:null)??null,round_number:focus?.round_number??(specific?round?.round_number:null)??null,player_id:state.view==='players'?playersSelection.steamid??null:state.view==='replay'?match?.replay?.players?.find(player=>player.index===state.radarPlayer)?.steamid??null:null,replay:state.view==='replay'?{tick:state.radarTick??frames[state.positionIndex]?.[0]??null,shot_id:state.selectedShotId,kill_id:state.selectedKillId,effect_id:state.selectedEffectId}:null,aim:clip?{match_id:clip.match_id,round_number:clip.round_number,clip_id:clip.burst_id,tick:point?.tick??null,reference_player_id:clip.targets[0]?.steamid??null,reference_manual:clip.reference_manual,display:state.aimView}:null,players:state.view==='players'?{tab:playersSelection.tab,compare_ids:[...(playersSelection.compareIds||[])]}:null,ai_coach:{provider:'deepseek',endpoint:'/api/coach'}};
}
window.CS2Analyst=Object.freeze({getContext:()=>structuredClone(analysisContext())});


function overview(scope){
  if(!scope.matches.length)return empty();const s=scope.stats,entry=scope.rounds.filter(round=>round.opening_kill||round.opening_death),entryRate=ratio(s.opening_kills,entry.length,100),trend=[...scope.matches].reverse(),metric=state.trendMetric;
  const matchCount=scope.matches.length;
  const maps=[...new Set(scope.matches.map(match=>match.map_name))];
  return `<div class="overview-summary">
    <span class="scope-eyebrow">${matchCount} ${t(matchCount===1?'MATCH':'MATCHES','场比赛')} <i></i> ${s.rounds} ${t(s.rounds===1?'ROUND':'ROUNDS','回合')}</span>
    <span class="scope-period">${esc(matchTime(trend[0]))} — ${esc(matchTime(trend.at(-1)))}</span>
  </div>
  <div class="metric-grid six">
    ${metricTile(t('Average damage per round','平均回合伤害'),format(s.adr,1),'',`${format(s.damage)} HP / ${roundCount(s.rounds)}`,t('Valid enemy HP damage divided by valid rounds.','有效敌方 HP 伤害 / 有效回合数。'))}
    ${metricTile('KAST',format(s.kast_pct,1),'%',`${s.kast_rounds} / ${roundCount(s.rounds)}`,t('Rounds with a kill, assist, survival, or a teammate trading your death within 5 seconds.','击杀、助攻、存活或死亡后5秒内被队友补枪，满足其一。'),'blue')}
    ${metricTile('K / D',format(s.kd,2),'',`${s.kills} K / ${s.deaths} D`,t('Enemy kills divided by deaths.','敌方击杀数 / 阵亡数。'),'violet')}
    ${metricTile(t('Headshot kill rate','爆头击杀率'),format(s.headshot_pct,1),'%',`${s.headshot_kills} / ${s.kills} ${t(s.kills===1?'kill':'kills','击杀')}`,t('Headshot kills divided by enemy kills.','爆头击杀数 / 敌方击杀数。'),'orange')}
    ${metricTile(t('Opening duel win rate','首个击杀交换'),format(entryRate,1),'%',t(`${s.opening_kills} won / ${s.opening_deaths} lost`,`${s.opening_kills} 首杀 / ${s.opening_deaths} 首死`),t('Your opening kills divided by the sum of your opening kills and opening deaths.','本人首杀数 / 本人首杀与首死之和。'),'blue')}
    ${metricTile(t('Round win rate','回合获胜'),format(s.win_pct,1),'%',`${s.wins} W / ${s.rounds-s.wins} L`,t('Rounds won as a share of parsed, valid rounds.','已解析有效回合的获胜占比。'),'mint')}
  </div>
  <div class="analytics-grid wide">
    <article class="card chart-panel">
      ${sectionTitle(t('Match performance','比赛表现'),`<div class="chart-switch" role="group" aria-label="${t('Performance metric','表现指标')}">${[['adr','ADR'],['kast_pct','KAST'],['kd','K/D']].map(([key,label])=>`<button type="button" data-trend="${key}" aria-pressed="${metric===key}">${label}</button>`).join('')}</div>`)}
      ${lineChart([{name:metric==='adr'?'ADR':metric==='kd'?'K/D':'KAST',color:palette.mint,data:trend.map((match,i)=>({x:i+1,y:aggregate(match.filteredRounds)[metric]}))}],{title:t('Performance by match','逐场比赛表现'),xLabel:t('Match order','比赛顺序'),empty:t('No chart data','暂无曲线样本'),integerX:true,yLabel:metric==='adr'?'ADR':metric==='kd'?'K/D':'KAST / %',maxY:metric==='kast_pct'?100:undefined})}
      <div class="trend-match-labels">${trend.map((match,i)=>`<button type="button" data-open-match="${esc(match.match_id)}"><span class="trend-index">${String(i+1).padStart(2,'0')}</span><strong>${esc(mapName(match.map_name))}</strong><small>${esc(match.match_time_verified?dayKey(match.match_started_at)?.slice(5):t('No date','未标注日期'))}</small></button>`).join('')}</div>
    </article>
    <article class="card">
      ${sectionTitle(t('Side comparison','阵营对比'),`<span class="micro-label">CT / T</span>`)}
      ${['CT','T'].map(side=>{
        const a=aggregate(scope.rounds.filter(round=>round.side===side));
        return `<div class="side-analysis ${side.toLowerCase()}"><div><span class="side-token">${side}</span><span>${roundCount(a.rounds)}</span><strong>${format(a.adr,1)}<small> ADR</small></strong></div><div class="side-stat-row"><span>K/D <b>${format(a.kd,2)}</b></span><span>KAST <b>${percent(a.kast_pct,1)}</b></span></div><div class="side-meter"><i style="width:${ratio(a.damage,Math.max(1,s.damage),100)||0}%"></i></div></div>`;
      }).join('')}
      <div class="side-total"><span>${t('Opening kills','首杀')}</span><strong>${s.opening_kills}</strong><span>${t('Opening deaths','首死')}</span><strong>${s.opening_deaths}</strong></div>
    </article>
  </div>
  <div class="analytics-grid map-review">
    <article class="card">
      ${sectionTitle(t('Map performance','地图表现'),`<span class="micro-label">${maps.length} ${t(maps.length===1?'MAP':'MAPS','张地图')}</span>`)}
      <div class="map-performance-grid">${maps.map(map=>{
        const matches=scope.matches.filter(match=>match.map_name===map);
        const stats=aggregate(matches.flatMap(match=>match.filteredRounds));
        return `<button type="button" class="map-performance ${mapClass(map)}" data-filter-map="${esc(map)}" ${radarMaps[map]?`style="--map-image:url('/assets/radars/${map}.png')"`:''}><div class="map-performance-header"><span>${esc(mapName(map))}</span><small>${matches.length} ${t(matches.length===1?'match':'matches','场')} · ${roundCount(stats.rounds)}</small></div><div class="map-performance-body"><div><strong>${format(stats.adr,1)}</strong><small>ADR</small></div><div><strong>${format(stats.kd,2)}</strong><small>K/D</small></div><div><strong>${percent(stats.kast_pct,0)}</strong><small>KAST</small></div></div><span class="map-open-arrow">↗</span></button>`;
      }).join('')}</div>
    </article>
    <article class="card review-flags">${sectionTitle(t('Review flags','复盘标记'),`<span class="micro-label">${t('ROUND REVIEW','回合复盘')}</span>`)}${reviewFlags(scope)}</article>
  </div>
  <article class="card margin-bottom">${sectionTitle(t('Round damage matrix','回合伤害矩阵'),`<div class="matrix-legend"><span>0 HP</span><i></i><span>200+ HP</span></div>`)}${roundMatrix(scope.matches)}</article>
  <article class="card no-padding margin-bottom"><div class="card-header">${sectionTitle(t('Recent matches','最近对局'),`<button class="text-button" type="button" data-go-view="matches">${t('View match archive','查看档案 ↗')}</button>`)}</div>${matchTable(scope.matches)}</article>`;
}
function roundCount(count){
  return `${count} ${t(count===1?'round':'rounds','回合')}`;
}
function reviewFlags(scope){
  const rules=[
    {label:t('Zero-damage deaths','零伤害阵亡'),color:'orange',filter:round=>round.deaths&&round.damage===0},
    {label:t('Opening deaths','回合首死'),color:'red',filter:round=>round.opening_death},
    {label:t('Multi-kill rounds','多杀回合'),color:'mint',filter:round=>round.kills>=2},
  ];
  return `<div class="review-flag-list">${rules.map(rule=>{
    const rows=scope.matches.flatMap(match=>match.filteredRounds.filter(rule.filter).map(round=>({match,round})));
    return `<div class="review-flag"><span class="flag-marker ${rule.color}"></span><span>${rule.label}</span><strong>${rows.length}</strong><div>${rows.slice(0,3).map(({match,round})=>`<button type="button" data-evidence="${esc(match.match_id)}:r${round.round_number}" title="${esc(mapName(match.map_name))} R${round.round_number}">R${round.round_number}</button>`).join('')}</div></div>`;
  }).join('')}</div>`;
}
function roundMatrix(matches){
  const numbers=[...new Set(matches.flatMap(match=>match.filteredRounds.map(round=>round.round_number)))].sort((a,b)=>a-b);
  return `<div class="round-matrix"><div class="matrix-axis"><span>${t('MAP / MATCH','地图 / 对局')}</span><div>${numbers.map(value=>`<small>${value}</small>`).join('')}</div></div>${matches.map(match=>{const byNumber=new Map(match.filteredRounds.map(round=>[round.round_number,round]));return `<div class="matrix-row"><button type="button" data-open-match="${esc(match.match_id)}"><b>${esc(mapName(match.map_name))}</b><small>${esc(match.match_time_verified?dayKey(match.match_started_at)?.slice(5):'—')}</small></button><div>${numbers.map(value=>{const round=byNumber.get(value);return round?`<button type="button" class="matrix-cell ${round.won?'won':''}" style="--cell-alpha:${round.damage?Math.min(.95,.18+round.damage/260*.77):.03}" data-evidence="${esc(match.match_id)}:r${round.round_number}" title="R${round.round_number} ${round.side} · ${round.kills}K/${round.deaths}D · ${round.damage} HP">${round.damage?round.damage:''}</button>`:'<span class="matrix-cell matrix-gap" aria-hidden="true"></span>';}).join('')}</div></div>`;}).join('')}</div>`;
}

function matchTable(matches){
  return `<div class="table-scroll"><table class="data-table">
    <thead><tr><th>${t('Match / Map','比赛 / 地图')}</th><th>${t('Match time','比赛时间')}</th><th>${t('Round score','回合比分')}</th><th class="number">K / D / A</th><th class="number">ADR</th><th class="number">KAST</th><th class="number">${t('Headshot rate','爆头率')}</th><th></th></tr></thead>
    <tbody>${matches.map(match=>{
      const s=aggregate(match.filteredRounds);
      const map=esc(mapName(match.map_name));
      return `<tr class="${state.selectedId===match.match_id?'selected-row':''}">
        <td><button class="match-link" data-open-match="${esc(match.match_id)}" type="button"><span class="map-symbol ${mapClass(match.map_name)}">${esc(mapInitial(match.map_name))}</span><span class="match-name"><span class="primary-cell">${map}</span><small>${s.rounds} ${t(s.rounds===1?'valid round':'valid rounds','个有效回合')}${state.side==='all'?'':` · ${state.side}`}</small></span></button></td>
        <td>${esc(matchTime(match))}<small>${match.match_time_verified?t('Verified by Steam GC','Steam GC 已核验'):t('Shown in parse order','按解析顺序展示')}</small></td>
        <td><span class="result-pill ${s.wins<s.rounds-s.wins?'loss':''}">${s.wins} : ${s.rounds-s.wins}</span></td>
        <td class="number">${s.kills} / ${s.deaths} / ${s.assists}</td>
        <td class="number teal-text">${format(s.adr,1)}</td><td class="number">${percent(s.kast_pct,1)}</td><td class="number">${percent(s.headshot_pct,1)}</td>
        <td><button class="text-button" data-open-match="${esc(match.match_id)}" aria-label="${t(`View ${map} details`,`查看 ${map} 详情`)}" type="button">${t('Details','详情 ↗')}</button></td>
      </tr>`;
    }).join('')}</tbody>
  </table></div>`;
}
function matchSelector(matches){return `<div class="match-selector-bar"><label>选择比赛 <select class="match-selector" aria-label="选择要复盘的比赛">${matches.map(match=>`<option value="${esc(match.match_id)}" ${state.selectedId===match.match_id?'selected':''}>${esc(mapName(match.map_name))} · ${esc(matchTime(match))} · ${match.filteredRounds.length} 回合</option>`).join('')}</select></label><span class="sample-badge">${state.side==='all'?'全阵营':`${state.side} 阵营`} · 仅展示有效回合</span></div>`;}
function matchView(scope){
  const match=currentMatch();if(!match)return empty();if(needsMatchDetail(match.match_id))return `${matchSelector(scope.matches)}${matchDetailState(match.match_id)}`;const rounds=match.filteredRounds,s=aggregate(rounds),round=currentRound(match),economic=rounds.map(r=>({x:r.round_number,y:r.analysis?.economy?.equipment_value}));
  return `${matchSelector(scope.matches)}<article class="match-hero ${mapClass(match.map_name)}" ${radarMaps[match.map_name]?`style="--map-image:url('/assets/radars/${match.map_name}.png')"`:''}><div class="hero-map"><div class="hero-map-symbol">${esc(mapInitial(match.map_name))}</div><div><h2>${esc(mapName(match.map_name))}</h2><p>${esc(matchTime(match,true))} · ${rounds.length} 回合</p></div></div><div class="hero-score"><strong>${s.wins} <span>:</span> ${rounds.length-s.wins}</strong><small>${state.side==='all'?'有效回合':'当前阵营'}</small></div><button type="button" class="button button-primary hero-replay" data-open-replay="${esc(match.match_id)}">▶ 战术回放</button></article>
  <div class="metric-grid six compact">${metricTile('K / D / A',`${s.kills} / ${s.deaths} / ${s.assists}`,'',`${format(s.kd,2)} K/D`)}${metricTile('ADR',format(s.adr,1),'',`${s.damage} HP`,'有效伤害 / 回合数。','blue')}${metricTile('KAST',format(s.kast_pct,1),'%',`${s.kast_rounds} / ${s.rounds}`,'击杀、助攻、存活或被补枪的回合占比。','violet')}${metricTile('爆头',format(s.headshot_pct,1),'%',`${s.headshot_kills} / ${s.kills}`,'爆头击杀 / 总击杀。','orange')}${metricTile('首杀 / 首死',`${s.opening_kills} / ${s.opening_deaths}`,'','回合首个击杀事件')}${metricTile('被补枪',format(s.traded_rounds),'次',`${percent(ratio(s.traded_rounds,s.deaths,100))} 阵亡`,'被队友在5秒内补枪的阵亡回合。','blue')}</div>
  <div class="analytics-grid wide"><article class="card">${sectionTitle('逐回合伤害',`<span class="micro-label">DAMAGE / ROUND</span>`)}${roundDamageChart(rounds)}${roundStrip(rounds,round)}</article><article class="card">${sectionTitle('开局装备',`<span class="micro-label">EQUIPMENT VALUE</span>`)}${lineChart([{name:'装备价值',color:palette.orange,data:economic}],{title:'逐回合开局装备价值',xLabel:'回合',integerX:true,yLabel:'装备 / $'})}</article></div>
  <article class="card selected-round-card">${sectionTitle(`ROUND ${String(round.round_number).padStart(2,'0')}`,`<button type="button" class="button button-quiet" data-open-replay="${esc(match.match_id)}" data-round-target="${round.round_number}">雷达定位 ↗</button>`)}${roundDetail(match,round)}</article>
  <div class="analytics-grid two"><article class="card">${sectionTitle('关键事件',tag(`R${round.round_number}`,'blue'))}${eventTimeline(match,round)}</article><article class="card">${sectionTitle('交战与转化',`<span class="micro-label">${rounds.length} ROUNDS</span>`)}${compactTactics(match)}</article></div>
  <article class="card no-padding margin-bottom"><div class="card-header">${sectionTitle('回合明细',`<span class="micro-label">${rounds.length} ROUNDS</span>`)}</div>${roundTable(rounds)}</article>`;
}
function roundDamageChart(rounds){const w=760,h=250,l=35,r=12,t=20,b=30,pw=w-l-r,ph=h-t-b,max=Math.max(150,...rounds.map(round=>round.damage)),slot=pw/rounds.length;return svgChart('逐回合有效伤害',`${[0,.5,1].map(f=>`<line class="chart-grid" x1="${l}" x2="${w-r}" y1="${t+ph*f}" y2="${t+ph*f}"/><text class="chart-text" x="${l-8}" y="${t+ph*f+4}" text-anchor="end">${Math.round(max*(1-f))}</text>`).join('')}${rounds.map((round,i)=>`<rect class="data-point" x="${l+i*slot+3}" y="${t+ph-round.damage/max*ph}" width="${Math.max(5,slot-6)}" height="${Math.max(2,round.damage/max*ph)}" rx="3" fill="${round.side==='CT'?palette.blue:palette.orange}" opacity="${round.round_number===state.roundNumber?1:.65}" data-round="${round.round_number}" role="button" tabindex="0"><title>R${round.round_number} · ${round.damage} HP · ${round.kills} K</title></rect><text class="chart-text" x="${l+i*slot+slot/2}" y="${h-9}" text-anchor="middle">${round.round_number}</text>`).join('')}`,w,h);}
function compactTactics(match){const a=match.analysis?.level2||{},e=a.engagements||{},o=a.opening_conversion||{},t=a.trading||{},c=a.clutches||{};return `<div class="tactical-metrics"><div><span>单一对手交战</span><strong>${percent(e.single_opponent_win_pct)}</strong><small>${e.single_opponent_wins??'—'} W / ${e.single_opponent_losses??'—'} L</small></div><div><span>首杀后回合获胜</span><strong>${percent(o.win_pct_after_opening_kill)}</strong><small>${o.wins_after_opening_kill??'—'} / ${o.opening_kill_rounds??'—'}</small></div><div><span>主动补枪</span><strong>${format(t.trade_kills)}</strong><small>5 秒事件窗口</small></div><div><span>残局获胜</span><strong>${format(c.wins)} / ${format(c.attempts)}</strong><small>1vN 机会</small></div></div>`;}

function roundStrip(rounds,selected){return `<div class="round-strip" role="group" aria-label="选择回合">${rounds.map(round=>`<button class="round-chip ${round.won?'':'loss'} ${round.side==='CT'?'ct':'t'} ${selected?.round_number===round.round_number?'selected':''}" type="button" data-round="${round.round_number}" aria-pressed="${selected?.round_number===round.round_number}" aria-label="第 ${round.round_number} 回合 ${round.side} ${round.won?'获胜':'失利'}，${round.kills} 杀 ${round.deaths} 死 ${round.damage} 伤害"><span class="round-no">${round.round_number}</span><span class="round-result">${round.won?'W':'L'}</span><span class="round-kills">${round.kills?`${round.kills}K`:'·'}</span></button>`).join('')}</div>`;}
function roundDetail(match,round){
  if(!round)return'';const a=round.analysis||{},e=a.economy||{},u=a.utility||{},c=a.clutch;
  return `<div class="round-summary"><h3>R${round.round_number}</h3>${tag(round.side,round.side==='CT'?'ct':'t')}${tag(round.won?'获胜':'失利',round.won?'teal':'red')}${round.opening_kill?tag('首杀','teal'):''}${round.opening_death?tag('首死','red'):''}${round.kast?tag('KAST','teal'):''}</div><div class="round-details-grid">${detailCell('K / D / A',`${round.kills} / ${round.deaths} / ${round.assists}`)}${detailCell('有效伤害',`${format(round.damage)} HP`)}${detailCell('装备价值',e.equipment_value!=null?`$${format(e.equipment_value)}`:'—')}${detailCell('可用余额',e.balance!=null?`$${format(e.balance)}`:'—')}${detailCell('道具伤害',u.damage!=null?`${format(u.damage)} HP`:'—')}${detailCell('主动补枪',format(a.trading?.trade_kills))}${detailCell('首次伤害',seconds(a.timing?.first_damage_seconds))}${detailCell('残局',c?`1v${c.opponents}`:a.clutch_roster_verified?'—':'未采集',c?(c.won?'获胜':'失利'):'')}</div>`;
}

function eventTimeline(match,round){
  const events=round.events||[],tickrate=number(match.provenance?.tickrate)||64;
  if(!events.length)return `<div class="metric-unavailable">暂无事件记录</div><div class="pill-group">${tag(`${round.kills} 次击杀`,'teal')}${tag(`${round.deaths} 次死亡`,round.deaths?'red':'muted')}${tag(`${round.assists} 次助攻`,'ct')}</div>`;
  return `<ol class="event-list">${events.slice(0,35).map(event=>{const type=event.type||event.event||event.kind||'event',at=firstNumber(event.seconds,event.elapsed_seconds,number(event.tick)!==null?(event.tick-round.start_tick)/tickrate:null);const dictionary={kill:'击杀',death:'死亡',damage:'造成伤害',damage_received:'受到伤害',utility_detonation:'道具生效',hurt:'造成伤害',assist:'协助击杀',flash:'闪光命中',flashbang:'投掷闪光',weapon_fire:'开枪',shot:'开枪',trade:'完成补枪',traded:'死亡后被补枪',bomb_planted:'安放 C4',bomb_defused:'拆除 C4',clutch_start:'进入残局',round_start:'回合开始',round_end:'回合结束'};const label=event.label||dictionary[type]||type;const amount=firstNumber(event.damage,event.hp_damage);return `<li><span class="event-time">${esc(stamp(at))}</span><span class="event-mark ${type.includes('death')?'death':type.includes('flash')||type.includes('smoke')?'utility':''}"></span><span><strong>${esc(label)}</strong>${event.weapon?` · ${esc(weaponName(event.weapon))}`:''}${amount!==null?` · ${format(amount)} HP`:''}${event.target_name||event.victim_name?` · ${esc(event.target_name||event.victim_name)}`:''}${event.headshot?' · 爆头':''}${event.utility?` · ${esc(weaponName(event.utility))}`:''}${event.actor?` · ${esc({self:'本人',teammate:'队友',opponent:'对手'}[event.actor]||event.actor)}`:''}${event.description?`<br><span class="muted-text">${esc(event.description)}</span>`:''}</span></li>`;}).join('')}</ol>${events.length>35?`<p class="compact-note">前 35 条 / 完整记录见 JSON</p>`:''}`;
}
function roundTable(rounds){return `<div class="table-scroll"><table class="data-table"><thead><tr><th>回合</th><th>阵营 / 结果</th><th class="number">K / D / A</th><th class="number">伤害</th><th>KAST</th><th>首个接触</th><th>死亡补枪</th></tr></thead><tbody>${rounds.map(round=>`<tr class="${round.round_number===state.roundNumber?'selected-row':''}"><td><button class="text-button" data-round="${round.round_number}" type="button">R${String(round.round_number).padStart(2,'0')} ↗</button></td><td>${tag(round.side,round.side==='CT'?'ct':'t')} <span class="${round.won?'teal-text':'red-text'}">${round.won?'W':'L'}</span></td><td class="number">${round.kills} / ${round.deaths} / ${round.assists}</td><td class="number">${format(round.damage)}</td><td>${round.kast?'<span class="teal-text">● 达成</span>':'<span class="muted-text">—</span>'}</td><td>${round.opening_kill?'首杀':round.opening_death?'首死':'—'}</td><td>${round.traded?'已被补枪':round.deaths?'未被补枪':'存活'}</td></tr>`).join('')}</tbody></table></div>`;}

function replayRound(match,round){return match?.replay?.rounds?.find(item=>item.round_number===round?.round_number)||null;}
function replayAvailable(match,round){const item=replayRound(match,round);return Boolean(item&&(Array.isArray(item.frames)||item.frames?.encoding==='gzip-base64-json'));}
function spatialMode(match,round){return state.spatialMode==='replay'&&!replayAvailable(match,round)?'route':state.spatialMode;}
function cachedFrames(item){if(!item)return [];if(Array.isArray(item.frames))return item.frames;if(replayCache.has(item)){const frames=replayCache.get(item);replayCache.delete(item);replayCache.set(item,frames);return frames;}return [];}
function playbackModel(match,round){
  const live=spatialMode(match,round)==='replay',item=live?replayRound(match,round):null,tickrate=number(match?.provenance?.tickrate)||64;
  const frames=live?cachedFrames(item):(round?.positions||[]).map(point=>[point.tick,point]);
  return {live,item,frames,tickrate,startTick:round?.start_tick||0,endTick:live?(item?.playback_end_tick??item?.end_tick??round.end_tick):frames.at(-1)?.[0]??round?.start_tick??0};
}
function replayFields(match){const fields=match.replay?.player_fields||['player_index','x','y','z','yaw','pitch','alive','team'];return Object.fromEntries(fields.map((name,index)=>[name,index]));}
function replayName(match,index){return match.replay?.players?.find(player=>player.index===index)?.name||(index===null||index===undefined?'环境 / 未知玩家':`玩家 ${index+1}`);}
async function decodePackedJson(encoded,signal){
  if(typeof DecompressionStream!=='function')throw new Error('browser_unsupported');
  if(!encoded||encoded.encoding!=='gzip-base64-json'||typeof encoded.data!=='string'||encoded.data.length>4*Math.ceil(MAX_REPLAY_BYTES/3)||!Number.isInteger(encoded.decoded_bytes)||encoded.decoded_bytes<1||encoded.decoded_bytes>MAX_REPLAY_BYTES)throw new Error('replay_limit_exceeded');
  if(signal.aborted)throw new DOMException('Cancelled','AbortError');
  const binary=atob(encoded.data),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),reader=stream.getReader(),decoder=new TextDecoder(),chunks=[];let size=0;
  const abort=()=>{reader.cancel().catch(()=>{});};signal.addEventListener('abort',abort,{once:true});
  try{while(true){if(signal.aborted)throw new DOMException('Cancelled','AbortError');const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_REPLAY_BYTES){await reader.cancel();throw new Error('replay_limit_exceeded');}chunks.push(decoder.decode(value,{stream:true}));}if(signal.aborted)throw new DOMException('Cancelled','AbortError');chunks.push(decoder.decode());}
  finally{signal.removeEventListener('abort',abort);reader.releaseLock();}
  if(encoded.decoded_bytes!=null&&size!==encoded.decoded_bytes)throw new Error('replay_invalid');
  return JSON.parse(chunks.join(''));
}
async function decodeReplayFrames(item,signal){
  const encoded=item.frames,frames=await decodePackedJson(encoded,signal);if(!Array.isArray(frames)||!frames.length||frames.length>MAX_REPLAY_FRAMES||encoded.count!=null&&frames.length!==encoded.count)throw new Error('replay_invalid');
  let previous=-Infinity;for(const frame of frames){if(!Array.isArray(frame)||number(frame[0])===null||frame[0]<item.start_tick||frame[0]>item.end_tick||frame[0]<=previous||!Array.isArray(frame[1])||frame[1].length>MAX_FRAME_PLAYERS)throw new Error('replay_invalid');previous=frame[0];for(const player of frame[1])if(!Array.isArray(player)||player.length<8||player.length>16||!Number.isInteger(player[0])||player[0]<0||player[0]>=MAX_FRAME_PLAYERS)throw new Error('replay_invalid');}
  return frames;
}
function requestReplayDecode(match,round){
  const item=replayRound(match,round);if(!item||cachedFrames(item).length||replayErrors.has(item)||replayDecode?.item===item)return;
  if(replayDecode)replayDecode.controller.abort();const controller=new AbortController();replayDecode={item,controller};
  decodeReplayFrames(item,controller.signal).then(frames=>{if(controller.signal.aborted)return;replayCache.set(item,frames);const kill=item.kills?.find(kill=>kill.id===state.selectedKillId);if(kill&&replayRound(currentMatch(),currentRound())===item){const index=frames.findIndex(frame=>frame[0]===kill.tick);if(index>=0)state.positionIndex=index;}while(replayCache.size>3)replayCache.delete(replayCache.keys().next().value);}).catch(error=>{if(error.name!=='AbortError')replayErrors.set(item,error.message==='browser_unsupported'?'当前浏览器不支持压缩回放，请更新浏览器；基础路线仍可查看。':error.message==='replay_limit_exceeded'?'这段回放超过浏览器安全读取上限，基础路线仍可查看。':'这段回放暂时无法解码，可重试或切换到基础路线。');}).finally(()=>{if(replayDecode?.item===item)replayDecode=null;const selected=currentMatch(),selectedRound=currentRound(selected);if(!controller.signal.aborted){refreshAimWorldForReplay(item);if(replayRound(selected,selectedRound)===item&&state.view==='replay'){ensureSelection();$('#view-replay').innerHTML=replayView(currentScope());updatePath();}}});
}
function replayShots(item){return Array.isArray(item?.shots)?item.shots:replayShotCache.get(item)||[];}
function replayShotsAvailable(item){return Array.isArray(item?.shots)||item?.shots?.encoding==='gzip-base64-json';}
function requestReplayShots(match,round){
  const item=replayRound(match,round);if(!item||Array.isArray(item.shots)||!item.shots||replayShotCache.has(item)||replayShotErrors.has(item)||replayShotDecode?.item===item)return;
  if(replayShotDecode)replayShotDecode.controller.abort();const controller=new AbortController();replayShotDecode={item,controller};
  decodePackedJson(item.shots,controller.signal).then(shots=>{if(controller.signal.aborted)return;if(!Array.isArray(shots)||shots.length>32768||item.shots.count!=null&&item.shots.count!==shots.length||shots.some(shot=>!shot||typeof shot.id!=='string'||number(shot.tick)===null||shot.tick<item.start_tick||shot.tick>item.end_tick||!Number.isInteger(shot.shooter_index)||!Array.isArray(shot.impacts)||!Array.isArray(shot.hurts)))throw new Error('replay_invalid');replayShotCache.set(item,shots);while(replayShotCache.size>3)replayShotCache.delete(replayShotCache.keys().next().value);}).catch(error=>{if(error.name!=='AbortError')replayShotErrors.set(item,error.message==='browser_unsupported'?'请更新浏览器以读取射击数据':'射击数据暂时无法读取');}).finally(()=>{if(replayShotDecode?.item===item)replayShotDecode=null;if(!controller.signal.aborted){refreshAimWorldForReplay(item);if(state.view==='replay'&&replayRound(currentMatch(),currentRound())===item){$('#view-replay').innerHTML=replayView(currentScope());updatePath();}}});
}
function requestAimTrajectory(window){
  const source=window?.trajectory_source;if(!source||aimTrajectoryCache.has(source)||aimTrajectoryErrors.has(source)||aimTrajectoryDecode?.source===source)return;
  cancelAimDecode();const controller=new AbortController();aimTrajectoryDecode={source,controller};
  decodePackedJson(source.trajectory,controller.signal).then(value=>{if(controller.signal.aborted)return;if(!value||!Array.isArray(value.points)||value.points.length>2048||!Array.isArray(value.targets)||value.targets.length>32||value.targets.some(target=>!Array.isArray(target.points)||target.points.length>2048)||value.geometry&&(!Array.isArray(value.geometry.camera)||value.geometry.camera.length>2048))throw new Error('replay_invalid');aimTrajectoryCache.set(source,value);while(aimTrajectoryCache.size>8)aimTrajectoryCache.delete(aimTrajectoryCache.keys().next().value);}).catch(error=>{if(error.name!=='AbortError')aimTrajectoryErrors.set(source,error.message==='browser_unsupported'?'请更新浏览器以读取轨迹':'这段轨迹暂时无法读取');}).finally(()=>{if(aimTrajectoryDecode?.source===source)aimTrajectoryDecode=null;if(!controller.signal.aborted&&state.view==='mechanics'&&state.labTab==='playback'&&selectedAimWindow()?.trajectory_source===source)render();});
}
const roundReasons={bomb_exploded:'C4 爆炸',bomb_defused:'C4 拆除',t_killed:'T 全员阵亡',ct_killed:'CT 全员阵亡',time_ran_out:'时间耗尽',hostages_not_rescued:'人质未获救',target_saved:'守住目标',hostages_rescued:'人质获救',ct_win:'CT 获胜',t_win:'T 获胜',draw:'平局',game_start:'比赛开始',t_surrender:'T 投降',ct_surrender:'CT 投降'};
function roundReasonIcon(reason){const path=reason==='bomb_exploded'?'<path d="M9 3h6v3H9zM15 4h4l2 3M7 8h10l2 11H5zM10 11v5M14 11v5"/>':reason==='bomb_defused'?'<path d="M12 3l8 4v5c0 5-8 9-8 9S4 17 4 12V7zM8 12l3 3 5-6"/>':['time_ran_out','target_saved'].includes(reason)?'<circle cx="12" cy="13" r="8"/><path d="M9 2h6M12 5v8l4 2"/>':['t_killed','ct_killed'].includes(reason)?'<path d="M5 4l14 16M19 4L5 20M4 4h4M16 4h4"/>':'<path d="M5 12h14M12 5v14"/>';return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;}
function replayRoundResult(match,round){const result=replayRound(match,round)?.result;return result||{winner_side:typeof round.won==='boolean'&&['CT','T'].includes(round.side)?round.won?round.side:round.side==='CT'?'T':'CT':null,reason:null,survivors:null};}
function replayResultsBoard(match,selected){
  const prior=(match.rounds||[]).filter(round=>round.round_number<=selected.round_number),known=prior.every(round=>typeof round.won==='boolean'),wins=prior.filter(round=>round.won===true).length,result=replayRoundResult(match,selected),survivors=result.survivors;
  return `<div class="replay-results-board"><div class="replay-team-score"><span>本人队伍</span><strong>${known?wins:'—'}<i>:</i>${known?prior.length-wins:'—'}</strong><span>对手</span><small>R${selected.round_number} 结束</small></div><div class="replay-round-results" role="group" aria-label="各回合结果">${match.filteredRounds.map(round=>{const row=replayRoundResult(match,round),counts=row.survivors,winner=row.winner_side,reason=roundReasons[row.reason]||'结束原因未记录',label=`R${round.round_number} · ${winner?`${winner} 获胜`:'胜方未记录'} · ${reason}${counts?` · 结束存活 CT ${counts.CT.count} / T ${counts.T.count}`:''}`;return `<button type="button" class="replay-result-round ${winner?winner.toLowerCase():''} ${selected.round_number===round.round_number?'selected':''}" data-round="${round.round_number}" aria-pressed="${selected.round_number===round.round_number}" aria-label="${esc(label)}" title="${esc(label)}"><small>R${round.round_number}</small><span>${roundReasonIcon(row.reason)}</span><strong>${winner||'—'}</strong><em>${counts?`${counts.CT.count} : ${counts.T.count}`:'— : —'}</em></button>`;}).join('')}</div></div><div class="replay-end-result"><strong class="${result.winner_side==='CT'?'ct-text':'t-text'}">${result.winner_side?`${result.winner_side} 获胜`:'回合结果'}</strong><span>${roundReasonIcon(result.reason)}${esc(roundReasons[result.reason]||'结束原因未记录')}</span><span>结束存活 <b class="ct-text">CT ${survivors?survivors.CT.count:'—'}</b><i>:</i><b class="t-text">${survivors?survivors.T.count:'—'} T</b></span></div>`;
}

function spatialPanel(match,round){
  const available=replayAvailable(match,round),mode=spatialMode(match,round),model=playbackModel(match,round),count=model.frames.length,item=replayRound(match,round),killCount=item?.kills?.length||0;
  const fields=match.replay?.player_fields||[],sampleHz=number(match.replay?.sample_hz),legacyInterval=number(match.provenance?.position_sample_seconds)||2;
  const sampleCopy=mode==='replay'?`${sampleHz?`${format(sampleHz)} Hz`:'高频全员回放'} · ${format(item?.frames?.count??count)} 帧`:`本人轨迹 · ${format(legacyInterval)} 秒采样 · ${round.positions.length} 点`;
  const layers=[['replay','全员回放'],['route','本人路线'],['death','死亡热图'],['engagement','交战点']];
  const controls=`<div class="path-controls"><button class="icon-button" id="play-path" type="button" aria-label="播放回合回放" aria-pressed="false" ${count<2?'disabled':''}>▶</button><input id="position-scrubber" type="range" min="0" max="${Math.max(0,count-1)}" value="${Math.min(state.positionIndex,Math.max(0,count-1))}" step="1" aria-label="回合回放时间" ${count<2?'disabled':''}><span id="position-time">0:00</span><span class="replay-duration">/ ${stamp((model.endTick-model.startTick)/model.tickrate)}</span><label class="playback-speed"><span class="sr-only">播放速度</span><select id="playback-speed" aria-label="播放速度">${[.25,.5,1,2,4].map(speed=>`<option value="${speed}" ${speed===state.playbackSpeed?'selected':''}>${speed}×</option>`).join('')}</select></label></div>`;
  const sidebar=mode==='replay'?`<aside class="replay-sidebar" aria-label="回放状态与击杀事件"><div class="replay-lineup"><div class="replay-scoreline"><span class="ct-text">CT <strong id="replay-ct-alive">—</strong></span><span class="section-label">存活</span><span class="t-text"><strong id="replay-t-alive">—</strong> T</span></div><div id="replay-roster" class="replay-roster"></div></div><div class="replay-telemetry">${replayShotControls(match,round,item)}</div><div class="replay-utility-events">${tacticalSidebar(match,round,item)}</div><div class="replay-kill-events"><div class="replay-kills-heading"><strong>本回合击杀</strong><span>${killCount} 个事件 · 点击跳转</span></div><div class="replay-kill-list" id="replay-kill-list">${killCount?item.kills.map(kill=>`<button type="button" class="replay-kill" data-kill="${esc(kill.id)}" aria-label="跳转到 ${seconds((kill.tick-round.start_tick)/model.tickrate)}，${esc(replayName(match,kill.attacker_index))} 击杀 ${esc(replayName(match,kill.victim_index))}"><time>${stamp((kill.tick-round.start_tick)/model.tickrate)}</time><span><span class="kill-attacker">${esc(replayName(match,kill.attacker_index))}</span><span class="kill-weapon">${esc(weaponName(kill.weapon))}${kill.headshot?' · 爆头':''}${kill.phase==='post_round'?' · 尾声':''}${kill.frame_observed===false?' · 击杀帧缺失':''}</span><span class="kill-victim">${esc(replayName(match,kill.victim_index))}</span></span><span class="kill-arrow" aria-hidden="true">↗</span></button>`).join(''):'<p class="compact-note">本回合没有记录到击杀事件。</p>'}</div><div id="replay-event-detail" class="replay-event-detail" role="status">选择击杀事件</div></div></aside>`:`<div class="path-insights">${detailCell('当前采样时间','—','从冻结时间结束计时').replace('<strong>—</strong>','<strong id="position-time-detail">—</strong>')}${detailCell('当前区域','—').replace('<strong>—</strong>','<strong id="position-place">—</strong>')}${detailCell('当前高度 Z','—','世界坐标单位').replace('<strong>—</strong>','<strong id="position-height">—</strong>')}<p class="coordinate-note">当前是每 ${format(legacyInterval)} 秒记录的本人存活路线，${available?'全员回放可切换。':'全员回放未提供。'}<br>路线：当前回合；死亡点 / 热图 / 交战点：当前阵营筛选下整场。</p></div>`;
  return `<article class="card margin-bottom radar-replay-card">${sectionTitle('回合回放',`<div class="segmented-control spatial-layers" role="group" aria-label="空间图层">${layers.map(([key,label])=>`<button type="button" data-spatial="${key}" aria-pressed="${mode===key}" ${key==='replay'&&!available?'disabled title="当前结果尚无高频全员回放"':''}>${label}</button>`).join('')}</div>`)}${mode==='replay'?replayResultsBoard(match,round):roundStrip(match.filteredRounds,round)}<div class="round-summary"><h3>R${round.round_number} · ${esc(mapName(match.map_name))}</h3>${tag(round.side,round.side==='CT'?'ct':'t')}${mode==='replay'?'<span id="replay-phase" class="replay-phase">交战阶段</span>':''}<span class="replay-sample-label">${esc(sampleCopy)}</span></div>${mode==='replay'?tacticalLayerControls(item):''}<div class="path-layout ${mode==='replay'?'all-player-replay':''} ${radarLevels(match).length>1?'split-floor-layout':''}"><div>${mode==='replay'?'<div id="replay-bomb-state" class="replay-bomb-state"></div>':''}<div class="path-stage ${radarLevels(match).length>1?'split-floor-stage':''}" id="path-stage" role="img" aria-label="当前回合雷达"><span class="path-badge">${radarMaps[match.map_name]?'RADAR PROJECTION':'WORLD COORDINATES / X · Y'}</span><span class="path-meta">${mode==='replay'?'全员状态':'本人路线'}${radarLevels(match).length>1?' · 双层同步':''}</span><div id="path-svg"></div><span class="path-coordinates" id="path-coordinates">—</span></div>${controls}${mode==='replay'?replayShotTimeline(match,round,item):''}${mode==='replay'?'<div class="replay-tactical-status" id="replay-tactical-status"></div>':''}<div class="replay-legend"><span><i class="legend-dot ct"></i>CT</span><span><i class="legend-dot t"></i>T</span><span>○ 本人</span><span>× 已死亡</span><span class="mobile-roster-hint">编号对应下方玩家名单</span>${mode==='replay'?'<span>箭头：观测视角方向</span>':''}${radarLevels(match).length>1?'<span>上下层同步播放</span>':''}</div></div>${sidebar}</div>${radarMaps[match.map_name]?'<p class="radar-credit">雷达参考：<a href="https://github.com/awpycs/awpy" target="_blank" rel="noopener noreferrer">AWPy map data</a> · v2000932</p>':''}</article>`;
}
function mechanicsView(scope){
  if(!scope.matches.length)return empty();let context=labContext(scope);if(state.labWeapon!=='all'&&!context.weapons.includes(state.labWeapon)){state.labWeapon='all';context=labContext(scope);}const tabs=[['playback','轨迹回放'],['targeting','定位与首发'],['stopping','移动与停步'],['spray','连续射击'],['weapons','武器对比']];
  const content=state.labTab==='playback'?aimPlaybackLab(context):state.labTab==='targeting'?targetingLab(context):state.labTab==='stopping'?stoppingLab(context):state.labTab==='spray'?sprayLab(context):weaponLab(context);
  return `<div class="lab-toolbar"><div class="lab-scope"><button type="button" data-lab-scope="all" aria-pressed="${state.labScope==='all'}">全部对局</button><button type="button" data-lab-scope="match" aria-pressed="${state.labScope==='match'}">所选对局</button></div>${state.labScope==='match'?`<select class="match-selector lab-match-selector" aria-label="选择分析比赛">${scope.matches.map(match=>`<option value="${esc(match.match_id)}" ${match.match_id===state.selectedId?'selected':''}>${esc(mapName(match.map_name))} · ${esc(matchTime(match))}</option>`).join('')}</select>`:''}<label class="lab-weapon-filter">${weaponGlyph('ak47')}<select id="lab-weapon" aria-label="武器筛选"><option value="all">全部武器</option>${context.weapons.map(weapon=>`<option value="${esc(weapon)}" ${state.labWeapon===weapon?'selected':''}>${esc(weaponName(weapon))}</option>`).join('')}</select></label><span class="lab-coverage">${context.matches.length} 场 · ${context.mechanics.coverage.captured_rounds} 个分析回合</span></div><div class="lab-tabs" role="tablist" aria-label="枪法分析">${tabs.map(([key,label])=>`<button role="tab" id="lab-tab-${key}" aria-controls="lab-panel" type="button" data-lab-tab="${key}" aria-selected="${state.labTab===key}" tabindex="${state.labTab===key?'0':'-1'}">${label}</button>`).join('')}</div><div class="lab-content" id="lab-panel" role="tabpanel" aria-labelledby="lab-tab-${state.labTab}">${content}</div>`;
}
function replayView(scope){const match=currentMatch();if(!match)return empty();if(needsMatchDetail(match.match_id))return `${matchSelector(scope.matches)}${matchDetailState(match.match_id)}`;const round=currentRound(match);return `${matchSelector(scope.matches)}${spatialPanel(match,round)}<div class="analytics-grid two"><article class="card">${sectionTitle('本回合事件',tag(`R${round.round_number}`,'blue'))}${eventTimeline(match,round)}</article><article class="card">${sectionTitle('回合数据',`<button type="button" class="text-button" data-evidence="${esc(match.match_id)}:r${round.round_number}">完整明细 ↗</button>`)}<div class="trace-metrics replay-round-stats"><div><span>K / D / A</span><strong>${round.kills} / ${round.deaths} / ${round.assists}</strong></div><div><span>有效伤害</span><strong>${format(round.damage)} HP</strong></div><div><span>开局装备</span><strong>${round.analysis?.economy?.equipment_value!=null?'$'+format(round.analysis.economy.equipment_value):'—'}</strong></div><div><span>道具伤害</span><strong>${format(round.analysis?.utility?.damage)} HP</strong></div></div></article></div>`;}

function frameIndexAtOrBefore(frames,tick){let low=0,high=frames.length-1,best=0;while(low<=high){const mid=(low+high)>>1;if(frames[mid][0]<=tick){best=mid;low=mid+1;}else high=mid-1;}return best;}
function preciseStamp(value){if(number(value)===null)return '—';return `${Math.floor(value/60)}:${(value%60).toFixed(2).padStart(5,'0')}`;}
function updatePath(){
  if(state.view!=='replay')return;
  const match=currentMatch(),round=currentRound(match);if(!match||!round||!$('#path-svg')||needsMatchDetail(match.match_id))return;
  if(spatialMode(match,round)!=='replay'){cancelReplayDecode();updateLegacyPath();return;}
  const model=playbackModel(match,round),item=model.item;
  requestReplayShots(match,round);
  if(!model.frames.length){const message=replayErrors.get(item);$('#path-svg').innerHTML=`<div class="replay-loading" role="status">${message?'':'<div class="spinner"></div>'}<strong>${message?'这段回放暂不可用':'载入回合回放'}</strong><p>${esc(message||'')}</p>${message?'<button type="button" class="button button-quiet" data-retry-replay>重试读取</button>':''}</div>`;$('#path-coordinates').textContent='全员回放 · 等待帧数据';if(!message)requestReplayDecode(match,round);return;}
  if(coachReplayTarget?.match_id===match.match_id&&(!coachReplayTarget.round_number||coachReplayTarget.round_number===round.round_number)){state.positionIndex=frameIndexAtOrBefore(model.frames,coachReplayTarget.tick);coachReplayTarget=null;}
  updateReplayFrame(match,round,model);
}
function radarLevel(match,point){const split=radarMaps[match.map_name]?.splitZ;return number(split)===null||number(point?.z)===null?null:point.z<split?'lower':'upper';}
function radarLevels(match){return number(radarMaps[match.map_name]?.splitZ)===null?['upper']:['upper','lower'];}
function radarImageName(match,level){return match.map_name+(number(radarMaps[match.map_name]?.splitZ)!==null&&level==='lower'?'_lower':'');}
function radarLevelLabel(level){return level==='lower'?'下层':'上层';}
function radarPointOnLevel(match,point,level){const floor=radarLevel(match,point);return !floor||floor===level;}
function clipRadarSegment(match,from,to,level){
  if(!from||!to||![from.x,from.y,to.x,to.y].every(value=>number(value)!==null))return null;
  const split=radarMaps[match.map_name]?.splitZ;if(number(split)===null||number(from.z)===null||number(to.z)===null)return [from,to];
  const a=radarPointOnLevel(match,from,level),b=radarPointOnLevel(match,to,level);if(a&&b)return [from,to];if(!a&&!b)return null;
  const fraction=(split-from.z)/(to.z-from.z),cross={x:from.x+(to.x-from.x)*fraction,y:from.y+(to.y-from.y)*fraction,z:split};
  return a?[from,cross]:[cross,to];
}
function radarSegmentPath(match,points,level,x,y){
  let result='',previous=null;
  for(let i=1;i<points.length;i++){const clipped=clipRadarSegment(match,points[i-1],points[i],level);if(!clipped){previous=null;continue;}const [from,to]=clipped,continuous=previous&&Math.abs(previous.x-from.x)<1e-6&&Math.abs(previous.y-from.y)<1e-6;result+=`${continuous?'':'M'+x(from.x)+','+y(from.y)}L${x(to.x)},${y(to.y)} `;previous=to;}
  return result.trim();
}
function radarPanels(match,render,records=null){
  const levels=radarLevels(match);if(levels.length===1)return render(levels[0]);
  return `<div class="radar-floors">${levels.map(level=>{const alive=(records||[]).filter(player=>player.alive&&radarLevel(match,player)===level);return `<section class="radar-floor-panel" data-radar-floor="${level}" aria-label="${radarLevelLabel(level)}雷达"><header><strong>${radarLevelLabel(level)}</strong>${records?`<span><b class="ct-text">CT ${alive.filter(player=>player.team===3).length}</b><i>·</i><b class="t-text">T ${alive.filter(player=>player.team===2).length}</b></span>`:''}</header>${render(level)}</section>`;}).join('')}</div>`;
}

function bombBlastLayer(match,bomb,tick,rate,x,y,level){
  const at=number(bomb.explosionTick),point=bomb.point;if(at===null||!point||!radarPointOnLevel(match,point,level))return '';
  const age=(tick-at)/rate;if(age<0||age>1.45)return '';const px=x(point.x),py=y(point.y),progress=age/1.45,radius=22+230*(1-(1-progress)**2),fade=(1-progress)**1.7;
  return `<g class="bomb-blast" opacity="${fade}"><title>C4 爆炸</title><circle cx="${px}" cy="${py}" r="${radius}" fill="url(#utility-blast-fill)" stroke="#f5c997" stroke-width="${3.5-2*progress}"/>${age>.08?`<circle cx="${px}" cy="${py}" r="${Math.max(10,radius*.72)}" fill="none" stroke="#f4a76e" stroke-width="1.7" stroke-opacity=".62"/>`:''}<circle cx="${px}" cy="${py}" r="${9+age*32}" fill="#ffe4bc" fill-opacity="${Math.max(0,.8-age*2.8)}"/></g>`;
}

function updateReplayPhase(item,tick,rate){
  const label=$('#replay-phase');if(!label)return;const decision=firstNumber(item?.decision_tick,item?.live_end_tick),post=decision!==null&&tick>decision;
  label.textContent=post?`回合尾声 +${format((tick-decision)/rate,1)}s`:'交战阶段';label.classList.toggle('is-post-round',post);
}

const tacticalKinds={smoke:{name:'烟雾',color:'#b0c4d7',icon:'◌'},fire:{name:'燃烧',color:'#f1a15f',icon:'♨'},flash:{name:'闪光',color:'#f2e6a8',icon:'✧'},he:{name:'手雷',color:'#ef8b86',icon:'✦'}};
function tacticalLayerControls(item){
  const available=Boolean(item?.tactical),telemetry=[['directions','射击方向','#8daecb',replayShotsAvailable(item)],['shots','弹着连线','#f1d5a4',replayShotsAvailable(item)||Boolean(item?.kills?.some(kill=>kill.bullet_impacts?.length))],['health','血量','#8ad4b7',true],['names','玩家名','#93a9bd',true]],utility=[['flights','投掷轨迹','#85bdc6'],...Object.entries(tacticalKinds).map(([kind,value])=>[kind,value.name,value.color]),['bomb','C4','#e8c381']].map(row=>[...row,available]);
  return `<div class="tactical-layer-bar"><span class="tactical-layer-caption">回放图层</span>${[...telemetry,...utility].map(([key,label,color,enabled])=>`<button type="button" class="tactical-layer-toggle" data-tactical-layer="${key}" aria-pressed="${state.effectLayers[key]}" ${enabled?'':'disabled'}><i style="--effect-color:${color}"></i>${label}</button>`).join('')}${info('实线连接实测弹着点；虚线表示射击方向。道具圆形为效果范围示意。')}</div>`;
}
function tacticalSidebar(match,round,item){
  const tactical=item?.tactical;if(!tactical)return '';const rate=number(match.provenance?.tickrate)||64,effects=tactical.effects||[],events=[...effects.map(effect=>({tick:effect.tick,id:effect.id,kind:effect.kind,player_index:effect.thrower_index,summary:effect.summary})),...(tactical.bomb?.events||[]).map((event,i)=>({...event,id:`bomb-${i}`,bomb:true}))].sort((a,b)=>a.tick-b.tick);
  return `<div class="replay-kills-heading tactical-events-heading"><strong>道具与 C4</strong><span>${events.length} 个事件</span></div><div class="tactical-event-list">${events.map(event=>{const meta=tacticalKinds[event.kind],summary=event.summary||{},label=event.bomb?bombEventName(event.kind):meta?.name||event.kind,detail=event.bomb?replayName(match,event.player_index):summary.enemy_damage?`${summary.enemy_damage} HP · ${summary.enemy_victims||0} 名对手`:summary.enemy_blind_seconds?`${format(summary.enemy_blind_seconds,1)}s 致盲 · ${summary.enemy_victims||0} 名对手`:replayName(match,event.player_index);return `<button type="button" class="tactical-event" data-tactical-id="${esc(event.id)}" data-tactical-tick="${event.tick}"><i style="color:${meta?.color||'#e8c381'}">${event.bomb?'◇':meta?.icon||'·'}</i><time>${stamp((event.tick-round.start_tick)/rate)}</time><span><strong>${esc(label)}</strong><small>${esc(detail)}</small></span></button>`;}).join('')||'<p class="compact-note">本回合没有道具事件</p>'}</div><div id="replay-utility-detail" class="replay-utility-detail"></div>`;
}
function bombEventName(kind){return {beginplant:'开始安放',abortplant:'取消安放',planted:'C4 已安放',begindefuse:'开始拆除',abortdefuse:'取消拆除',dropped:'C4 掉落',pickup:'拾取 C4',defused:'C4 已拆除',exploded:'C4 爆炸'}[kind]||'C4 状态';}
function pointFromTuple(point){return Array.isArray(point)&&number(point[0])!==null&&number(point[1])!==null?{x:point[0],y:point[1],z:point[2]}:point&&number(point.x)!==null&&number(point.y)!==null?point:null;}
function tacticalAt(match,item,tick,rate){
  const tactical=item?.tactical||{},effects=tactical.effects||[],active=effects.filter(effect=>effect.tick<=tick&&(number(effect.end_tick)!==null?tick<=effect.end_tick:tick-effect.tick<=rate)),blinds=new Map();
  for(const effect of effects.filter(effect=>effect.kind==='flash'))for(const impact of effect.impacts||[]){const duration=number(impact.blind_seconds),at=number(impact.tick)??effect.tick;if(duration!==null&&duration>0&&at<=tick&&tick<at+duration*rate){const previous=blinds.get(impact.victim_index)||{seconds:0,relation:impact.relation};blinds.set(impact.victim_index,{seconds:Math.max(previous.seconds,(at+duration*rate-tick)/rate),relation:impact.relation});}}
  return {tactical,active,blinds};
}
function renderTacticalLayer(match,item,tick,rate,x,y,onMap,level,records){
  const {tactical,active,blinds}=tacticalAt(match,item,tick,rate),scale=Math.abs(x(1)-x(0)),atLevel=point=>radarPointOnLevel(match,point,level);
  let layer='';
  if(state.effectLayers.flights)for(const flight of tactical.grenades||[]){
    if(tick<flight.start_tick||tick>flight.end_tick)continue;
    const points=(flight.points||[]).filter(point=>point[0]<=tick).map(point=>({x:point[1],y:point[2],z:point[3]}));
    const current=points.at(-1);if(!current)continue;const meta=tacticalKinds[flight.kind]||tacticalKinds.he,path=radarSegmentPath(match,points,level,x,y),marker=onMap(current)&&atLevel(current);
    if(!path&&!marker)continue;
    layer+=`<g class="utility-flight"><path d="${path}" fill="none" stroke="${meta.color}" stroke-width="3" stroke-dasharray="6 5"/>${marker?`<circle cx="${x(current.x)}" cy="${y(current.y)}" r="7" fill="${meta.color}" stroke="#0a1621" stroke-width="2"/><text x="${x(current.x)+12}" y="${y(current.y)-10}" fill="${meta.color}" font-size="18" paint-order="stroke" stroke="#07121c" stroke-width="4">${meta.icon}</text>`:''}</g>`;
  }
  for(const effect of active){if(!state.effectLayers[effect.kind])continue;const point=pointFromTuple(effect.position);if(!point||!onMap(point)||!atLevel(point))continue;const meta=tacticalKinds[effect.kind]||tacticalKinds.he,age=(tick-effect.tick)/rate,px=x(point.x),py=y(point.y),persistent=number(effect.end_tick)!==null,remaining=persistent?(effect.end_tick-tick)/rate:null,opacity=1,selected=state.selectedEffectId===effect.id;
    if(effect.kind==='smoke'&&persistent){const radius=144*scale,fade=Math.min(1,age/.5,Math.max(.08,remaining/1.2));layer+=`<g class="utility-smoke" opacity="${opacity*fade}"><circle cx="${px}" cy="${py}" r="${radius}" fill="url(#utility-smoke-fill)" stroke="${meta.color}" stroke-width="${selected?2.8:1.6}" stroke-opacity=".45"/><circle cx="${px-radius*.35}" cy="${py+radius*.08}" r="${radius*.56}" fill="#b9cddd" fill-opacity=".065"/><circle cx="${px+radius*.31}" cy="${py-radius*.12}" r="${radius*.62}" fill="#c0d0dc" fill-opacity=".07"/><text x="${px}" y="${py+5}" fill="#d9e4ec" font-size="17" text-anchor="middle">${format(remaining,1)}s</text></g>`;}
    else if(effect.kind==='fire'&&persistent){const radius=110*scale;layer+=`<g class="utility-fire" opacity="${opacity}"><circle cx="${px}" cy="${py}" r="${radius}" fill="url(#utility-fire-fill)" stroke="#ef9d61" stroke-width="1.5" stroke-dasharray="5 7" stroke-opacity=".55"/><text x="${px}" y="${py+6}" fill="#ffd3a9" font-size="22" text-anchor="middle">♨</text><text x="${px}" y="${py+25}" fill="#efb67e" font-size="15" text-anchor="middle">${format(remaining,1)}s</text></g>`;}
    else{const radius=(16+age*72)*Math.min(1.2,Math.max(.6,scale*4.4)),fade=Math.max(.08,1-age);layer+=`<g class="utility-burst ${effect.kind}" opacity="${opacity*fade}"><circle cx="${px}" cy="${py}" r="${radius}" fill="${meta.color}" fill-opacity=".07" stroke="${meta.color}" stroke-width="3"/><circle cx="${px}" cy="${py}" r="9" fill="${meta.color}"/><text x="${px+14}" y="${py-12}" fill="${meta.color}" font-size="20" paint-order="stroke" stroke="#07121c" stroke-width="4">${meta.icon}</text></g>`;}
  }
  for(const [index]of blinds)if(!records.some(player=>player.index===index&&player.alive))blinds.delete(index);
  if(state.effectLayers.flash)for(const player of records){const blind=blinds.get(player.index);if(!blind||!onMap(player)||!atLevel(player))continue;layer+=`<g class="utility-blind-ring" opacity="1"><circle cx="${x(player.x)}" cy="${y(player.y)}" r="23" fill="#f4e6ad" fill-opacity=".08" stroke="#f4e6ad" stroke-width="3" stroke-dasharray="5 4"/><text x="${x(player.x)+26}" y="${y(player.y)+7}" fill="#f5e9b4" font-size="18" paint-order="stroke" stroke="#07121c" stroke-width="4">✧ ${format(blind.seconds,1)}s</text></g>`;}
  const bomb=bombAt(tactical.bomb,tick,rate,records);if(state.effectLayers.bomb&&bomb.carrierIndex===null&&bomb.point&&onMap(bomb.point)&&atLevel(bomb.point)){const px=x(bomb.point.x),py=y(bomb.point.y),color=bomb.terminal==='defused'?palette.mint:bomb.terminal==='exploded'?palette.red:'#e8c381';layer+=`<g class="utility-bomb" opacity="1"><title>C4 · 持有者 / 事件坐标</title><rect x="${px-11}" y="${py-9}" width="22" height="18" rx="3" fill="#16202b" stroke="${color}" stroke-width="2.5"/>${bomb.planted?`<circle cx="${px}" cy="${py}" r="21" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="4 5"/>`:''}<text x="${px}" y="${py+4}" fill="${color}" font-size="10" text-anchor="middle" font-weight="700">C4</text></g>`;}
  return layer+(state.effectLayers.bomb?bombBlastLayer(match,bomb,tick,rate,x,y,level):'');
}
function bombAt(data,tick,rate,records){
  const events=(data?.events||[]).filter(event=>event.tick<=tick),latest=events.at(-1),plant=events.findLast(event=>event.kind==='planted'),terminal=events.findLast(event=>event.kind==='defused'||event.kind==='exploded'),carrier=(data?.carrier_frames||[]).findLast(frame=>frame[0]<=tick),lastPosition=events.findLast(event=>pointFromTuple(event.position)),stateEvent=events.findLast(event=>['dropped','pickup','beginplant','planted','defused','exploded'].includes(event.kind));let point=null,carrierIndex=null;
  const planted=Boolean(plant&&!terminal),dropping=stateEvent?.kind==='dropped',carried=!planted&&!terminal&&!dropping;
  if(carried&&carrier&&tick-carrier[0]<=rate*.3){carrierIndex=carrier[1];point={x:carrier[2],y:carrier[3],z:carrier[4]};}else if(planted||terminal||dropping)point=pointFromTuple(((planted||terminal)&&plant?plant:lastPosition)?.position);
  const defusing=planted&&latest?.kind==='begindefuse',planting=carried&&latest?.kind==='beginplant',knownPlant=(data?.plants||[]).find(row=>row.tick===plant?.tick),knownEnd=number(knownPlant?.terminal_tick),until=planted&&knownEnd!==null&&knownEnd>tick?(knownEnd-tick)/rate:null;
  return {point,carrierIndex,planted,defusing,planting,terminal:terminal?.kind,latest,explosionTick:terminal?.kind==='exploded'?terminal.tick:null,terminalElapsed:terminal?(tick-terminal.tick)/rate:null,elapsed:planted?(tick-plant.tick)/rate:null,until,terminalKind:knownPlant?.terminal_kind,defuseElapsed:defusing?(tick-latest.tick)/rate:null,plantElapsed:planting?(tick-latest.tick)/rate:null,status:terminal?bombEventName(terminal.kind):defusing?'正在拆除':planted?'C4 已安放':planting?'正在安放':dropping?'C4 掉落':carrierIndex!==null?'携带 C4':'C4 未观测'};
}
function tacticalEffectDetail(match,item,effect,tick,rate){
  const meta=tacticalKinds[effect.kind]||{},summary=effect.summary||{},flight=(item.tactical?.grenades||[]).find(flight=>flight.id===effect.flight_id),duration=number(effect.end_tick)!==null?(effect.end_tick-effect.tick)/rate:null,flightDuration=flight&&number(flight.start_tick)!==null&&number(flight.end_tick)!==null?(flight.end_tick-flight.start_tick)/rate:null,cell=(label,value)=>`<span>${esc(label)}<b>${esc(value)}</b></span>`;
  let stats='';
  if(effect.kind==='smoke'){
    const phase=tick<effect.tick?'尚未起效':number(effect.end_tick)!==null?(tick<effect.end_tick?'烟雾持续中':'已消散'):'已起效';
    stats=cell('状态',phase)+cell('持续时间',duration!==null?`${format(duration,1)}s`:'消散未采集')+(flightDuration!==null?cell('飞行记录',`${format(flightDuration,1)}s`):'');
  }else if(effect.kind==='flash'){
    stats=cell('对手致盲',`${format(summary.enemy_blind_seconds,1)}s · ${format(summary.enemy_victims)} 人`)+cell('队友致盲',`${format(summary.team_blind_seconds,1)}s · ${format(summary.team_victims)} 人`);
    const selfSeconds=(effect.impacts||[]).filter(impact=>impact.relation==='self').reduce((total,impact)=>total+(number(impact.blind_seconds)||0),0);if(selfSeconds)stats+=cell('本人致盲',`${format(selfSeconds,1)}s`);
  }else{
    stats=cell('对手伤害',`${format(summary.enemy_damage)} HP · ${format(summary.enemy_victims)} 人`)+cell('队友伤害',`${format(summary.team_damage)} HP · ${format(summary.team_victims)} 人`);
    if(number(summary.self_damage)!==null&&summary.self_damage>0)stats+=cell('本人伤害',`${format(summary.self_damage)} HP`);
    if(effect.kind==='fire')stats+=cell('持续时间',duration!==null?`${format(duration,1)}s`:'熄灭未采集');
  }
  const outcomes=summary.utility_kills||summary.kills_during_blind?`<div class="utility-outcomes">${summary.utility_kills?`<span>${summary.utility_kills} 次道具击杀</span>`:''}${summary.kills_during_blind?`<span>${summary.kills_during_blind} 次致盲期间击杀</span>`:''}</div>`:'';
  return `<strong style="color:${meta.color}">${esc(meta.name)} · ${esc(replayName(match,effect.thrower_index))}</strong><div class="utility-impact-stats">${stats}</div>${outcomes}${(effect.impacts||[]).map(impact=>`<span class="utility-victim">${esc(replayName(match,impact.victim_index))}<b>${number(impact.blind_seconds)!==null?`${format(impact.blind_seconds,1)}s`:number(impact.damage)!==null?`${format(impact.damage)} HP`:'—'}</b></span>`).join('')}`;
}
function updateTacticalStatus(match,item,tick,rate,{active,blinds,bomb}){
  const status=$('#replay-tactical-status');if(status){const count=kind=>active.filter(effect=>effect.kind===kind).length;status.innerHTML=item.tactical?`${Object.entries(tacticalKinds).filter(([kind])=>count(kind)>0).map(([kind,meta])=>`<span><i style="background:${meta.color}"></i>${meta.name} ${count(kind)}</span>`).join('')}<span class="${blinds.size?'tactical-blind-active':''}">✧ ${blinds.size} 人致盲</span><span class="tactical-idle">${active.length?'当前效果':'当前无活跃道具效果'}</span>`:'';}
  const bombBox=$('#replay-bomb-state');if(bombBox){bombBox.hidden=!item.tactical||!state.effectLayers.bomb;bombBox.innerHTML=`<span class="bomb-state-icon ${bomb.planted?'is-planted':''}">◇</span><div><strong>${esc(bomb.status)}</strong><small>${bomb.explosionTick!==null?`爆炸后 ${format(bomb.terminalElapsed,1)}s`:bomb.defuseElapsed!==null?`拆除中 ${format(bomb.defuseElapsed,1)}s`:bomb.plantElapsed!==null?`安放中 ${format(bomb.plantElapsed,1)}s`:bomb.elapsed!==null?`已安放 ${format(bomb.elapsed,1)}s`:bomb.carrierIndex!==null?esc(replayName(match,bomb.carrierIndex)):bomb.latest?esc(replayName(match,bomb.latest.player_index)):''}</small></div>`;}
  const selected=(item.tactical?.effects||[]).find(effect=>effect.id===state.selectedEffectId),detail=$('#replay-utility-detail');if(detail)detail.innerHTML=selected?tacticalEffectDetail(match,item,selected,tick,rate):'';
  $$('[data-tactical-id]').forEach(button=>button.classList.toggle('selected',button.dataset.tacticalId===state.selectedEffectId));
}
function jumpToTactical(tick,id){stopPlayback();const match=currentMatch(),round=currentRound(match),item=replayRound(match,round),frames=cachedFrames(item);state.selectedEffectId=id;state.selectedKillId=null;if(frames.length){const next=frames.findIndex(frame=>frame[0]>=tick);state.positionIndex=next>=0?next:frames.length-1;updatePath();}else requestReplayDecode(match,round);}

function replayShotControls(match,round,item){
  if(!replayShotsAvailable(item))return '';const rate=number(match.provenance?.tickrate)||64,shots=replayShots(item),loading=!Array.isArray(item.shots)&&!replayShotCache.has(item),error=replayShotErrors.get(item);
  if(loading)return `<div class="replay-kills-heading replay-shots-heading"><strong>全员射击</strong><span>${format(item.shots.count)} 发</span></div><div class="replay-shot-detail" role="status">${error?`${esc(error)} <button type="button" class="text-button" data-retry-shots>重试</button>`:'正在读取射击记录…'}</div>`;
  return `<div class="replay-kills-heading replay-shots-heading"><strong>全员射击</strong><span>${shots.length} 发</span></div><div class="replay-shot-picker"><button type="button" class="icon-button" data-replay-shot-step="-1" aria-label="上一发">‹</button><select id="replay-shot-select" aria-label="选择全员射击时刻"><option value="">选择开枪时刻</option>${shots.map((shot,index)=>`<option value="${esc(shot.id)}" ${shot.id===state.selectedShotId?'selected':''}>${preciseStamp((shot.tick-round.start_tick)/rate)} · ${esc(replayName(match,shot.shooter_index))} · ${esc(weaponName(shot.weapon))}</option>`).join('')}</select><button type="button" class="icon-button" data-replay-shot-step="1" aria-label="下一发">›</button></div><div id="replay-shot-detail" class="replay-shot-detail"></div>`;
}
function replayShotTimeline(match,round,item){
  const shots=replayShots(item);if(!shots.length)return '';const duration=Math.max(1,(item?.playback_end_tick??item?.end_tick??round.end_tick)-round.start_tick),players=match.replay?.players||[],decision=firstNumber(item?.decision_tick,item?.live_end_tick),boundary=decision!==null&&decision<round.start_tick+duration?5+(decision-round.start_tick)/duration*710:null;
  return `<div class="replay-shot-timeline"><span>全员开枪</span><svg viewBox="0 0 720 30" role="group" aria-label="全员射击时间轴">${boundary!==null?`<rect x="${boundary}" y="0" width="${715-boundary}" height="30" fill="#d4ab72" fill-opacity=".07"/><path d="M${boundary} 2V28" stroke="#a88961" stroke-width="1" stroke-dasharray="3 3"><title>胜负判定 · 回合尾声开始</title></path>`:''}<path d="M5 24H715" stroke="#304457"/>${shots.map(shot=>{const x=5+(shot.tick-round.start_tick)/duration*710,player=players.find(player=>player.index===shot.shooter_index),color=shot.hurts?.length?palette.mint:player?.team===3?palette.blue:palette.orange;return `<path d="M${x} 24V${shot.hurts?.length?6:15}" stroke="${color}" stroke-width="3" stroke-opacity=".65" data-replay-shot="${esc(shot.id)}" tabindex="0" role="button" aria-label="${esc(replayName(match,shot.shooter_index))} ${preciseStamp((shot.tick-round.start_tick)/(match.provenance?.tickrate||64))}"><title>${esc(replayName(match,shot.shooter_index))} · ${esc(weaponName(shot.weapon))}</title></path>`;}).join('')}<path id="replay-shot-cursor" d="M5 1V29" stroke="#e4edf5" stroke-width="1.5"/></svg></div>`;
}
function jumpToShot(id){
  stopPlayback();const match=currentMatch(),round=currentRound(match),item=replayRound(match,round),shot=replayShots(item).find(shot=>shot.id===id);if(!shot)return;state.selectedShotId=id;state.selectedKillId=null;state.selectedEffectId=null;state.radarPlayer=shot.shooter_index;const frames=cachedFrames(item);if(frames.length){const index=frames.findIndex(frame=>frame[0]>=shot.tick);state.positionIndex=index<0?frames.length-1:index;updatePath();}else requestReplayDecode(match,round);
}
function radarShotLayer(match,item,tick,rate,x,y,level,records){
  const windowTicks=rate*.28,shots=replayShots(item).filter(shot=>shot.tick<=tick&&tick-shot.tick<=windowTicks),loose=(item.unassociated_impacts||[]).filter(impact=>impact.tick<=tick&&tick-impact.tick<=windowTicks);
  const rays=[...shots.flatMap(shot=>(shot.impacts||[]).map(impact=>({...impact,origin:impact.origin||shot.origin,shooter_index:shot.shooter_index,shot_id:shot.id,weapon:shot.weapon}))),...loose];
  const directions=state.effectLayers.directions?shots.filter(shot=>shot.direction&&pointFromTuple(shot.origin)).map(shot=>{
    const from=pointFromTuple(shot.origin),yaw=shot.direction.yaw*Math.PI/180,pitch=shot.direction.pitch*Math.PI/180;if(![yaw,pitch].every(Number.isFinite))return '';
    const to={x:from.x+Math.cos(yaw)*Math.cos(pitch)*512,y:from.y+Math.sin(yaw)*Math.cos(pitch)*512,z:from.z-Math.sin(pitch)*512},segment=clipRadarSegment(match,from,to,level);if(!segment)return '';const [start,end]=segment,opacity=Math.max(.12,1-(tick-shot.tick)/windowTicks)*.6;
    return `<path class="replay-fire-direction" d="M${x(start.x)},${y(start.y)}L${x(end.x)},${y(end.y)}" fill="none" stroke="#c7d8e5" stroke-width="1.8" stroke-dasharray="8 6" opacity="${opacity}"><title>${esc(replayName(match,shot.shooter_index))} · 射击方向</title></path>`;
  }).join(''):'';
  return directions+(state.effectLayers.shots?rays.map(impact=>{
    const from=pointFromTuple(impact.origin),to=pointFromTuple(impact.position),segment=clipRadarSegment(match,from,to,level);if(!segment)return '';const [start,end]=segment,player=records.find(player=>player.index===impact.shooter_index),color=player?.team===3?'#9bc8ff':player?.team===2?'#f2c98d':'#b7c5d4',opacity=Math.max(.12,1-(tick-impact.tick)/windowTicks)*.8,selected=state.selectedShotId===impact.shot_id;
    return `<g class="replay-bullet-ray" opacity="${opacity}"><title>${esc(replayName(match,impact.shooter_index))} · ${esc(weaponName(impact.weapon))} · 弹着连线</title><path d="M${x(start.x)},${y(start.y)}L${x(end.x)},${y(end.y)}" fill="none" stroke="${color}" stroke-width="${selected?3.5:2}" stroke-linecap="round"/>${radarPointOnLevel(match,to,level)?`<circle cx="${x(to.x)}" cy="${y(to.y)}" r="${selected?4:2.8}" fill="${color}"/>`:''}</g>`;
  }).join(''):'');
}

function updateReplayShotDetail(match,item,tick,rate){
  const detail=$('#replay-shot-detail');if(!detail)return;const selected=replayShots(item).find(shot=>shot.id===state.selectedShotId),recent=replayShots(item).findLast(shot=>shot.tick<=tick&&tick-shot.tick<=rate*.28),shot=selected?.tick===tick?selected:recent;
  if(!shot){if(detail.dataset.shotId!==''){detail.dataset.shotId='';detail.innerHTML='<span>选择射击时刻查看弹着与伤害</span>';}return;}if(detail.dataset.shotId===shot.id)return;detail.dataset.shotId=shot.id;const impacts=shot.impacts?.length||0,hurts=shot.hurts||[];
  const parameters=shot.fire_telemetry_status==='observed'?`<details class="replay-shot-telemetry"><summary>射击参数</summary><dl>${[['水平角',shot.direction?.yaw,'°',1],['俯仰角',shot.direction?.pitch,'°',1],['后坐索引',shot.recoil_index,'',2],['散布',shot.spread,'',4],['不准确度',shot.inaccuracy,'',4],['弹匣余量',shot.fire_telemetry?.num_bullets_remaining,'',0]].map(([label,value,unit,digits])=>`<div><dt>${label}</dt><dd>${format(value,digits)}${number(value)!==null?unit:''}</dd></div>`).join('')}</dl></details>`:'';
  detail.innerHTML=`<strong>${esc(replayName(match,shot.shooter_index))}<small>${esc(weaponName(shot.weapon))} · ${preciseStamp(shot.seconds)}</small></strong><div class="replay-shot-metrics"><span>弹着 <b>${impacts}</b></span><span>伤害 <b>${format(sum(hurts,'damage'))} HP</b></span></div>${hurts.map(hurt=>`<p><span>${esc(replayName(match,hurt.victim_index))} · ${esc(aimHitgroups[hurt.hitgroup]||'命中')}</span><b>−${format(hurt.damage)} HP</b></p>`).join('')}${!impacts?`<small class="shot-impact-missing">${shot.direction?'仅有射击方向 · 弹着未记录':'弹着未记录'}</small>`:''}${parameters}`;
  const select=$('#replay-shot-select');if(select)select.value=shot.id;
}
function updateReplayFrame(match,round,model,renderTick=null){
  const fields=replayFields(match),frames=model.frames,index=Math.min(Math.max(0,state.positionIndex),frames.length-1),frame=frames[index],tick=number(renderTick)??frame[0],item=model.item,w=1024,h=1024;state.positionIndex=index;state.radarTick=tick;
  const records=frame[1].map(row=>({index:row[fields.player_index],x:row[fields.x],y:row[fields.y],z:row[fields.z],yaw:row[fields.yaw],alive:row[fields.alive]===1||row[fields.alive]===true,team:row[fields.team],health:number(row[fields.health]),armor:number(row[fields.armor])}));
  const nextFrame=frames[index+1],gap=nextFrame?nextFrame[0]-frame[0]:0,blend=gap>0&&gap<=model.tickrate*.2?Math.max(0,Math.min(1,(tick-frame[0])/gap)):0;
  if(blend)for(const player of records){const next=nextFrame[1].find(row=>row[fields.player_index]===player.index);if(!next||!player.alive||!(next[fields.alive]===1||next[fields.alive]===true)||next[fields.team]!==player.team||![player.x,player.y,next[fields.x],next[fields.y]].every(value=>number(value)!==null)||Math.hypot(player.x-next[fields.x],player.y-next[fields.y])>200)continue;for(const axis of ['x','y','z'])if(number(player[axis])!==null&&number(next[fields[axis]])!==null)player[axis]+=(next[fields[axis]]-player[axis])*blend;if(number(player.yaw)!==null&&number(next[fields.yaw])!==null)player.yaw+=wrappedAngle(next[fields.yaw]-player.yaw)*blend;}
  const valid=point=>number(point?.x)!==null&&number(point?.y)!==null,radar=radarMaps[match.map_name];let bounds=null;
  if(!radar){bounds=replayBounds.get(frames);if(!bounds){bounds={minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity};for(const f of frames)for(const row of f[1]){const px=row[fields.x],py=row[fields.y];if(number(px)===null||number(py)===null)continue;bounds.minX=Math.min(bounds.minX,px);bounds.maxX=Math.max(bounds.maxX,px);bounds.minY=Math.min(bounds.minY,py);bounds.maxY=Math.max(bounds.maxY,py);}if(!Number.isFinite(bounds.minX))bounds={minX:0,maxX:1,minY:0,maxY:1};replayBounds.set(frames,bounds);}}
  const scale=radar?1:Math.min((w-110)/Math.max(1,bounds.maxX-bounds.minX),(h-110)/Math.max(1,bounds.maxY-bounds.minY)),x=value=>radar?(value-radar.x)/radar.scale:(w-(bounds.maxX-bounds.minX)*scale)/2+(value-bounds.minX)*scale,y=value=>radar?(radar.y-value)/radar.scale:h-(h-(bounds.maxY-bounds.minY)*scale)/2-(value-bounds.minY)*scale,onMap=point=>valid(point)&&x(point.x)>=0&&x(point.x)<=w&&y(point.y)>=0&&y(point.y)<=h;
  const ownSteamid=String(state.data.profile?.steamid64||match.player?.steamid||''),ownIndex=match.replay.players?.find(player=>String(player.steamid)===ownSteamid)?.index,at=(tick-round.start_tick)/model.tickrate,exactKills=(item.kills||[]).filter(kill=>(state.playing?kill.tick<=tick&&tick-kill.tick<=model.tickrate*.3:kill.tick===tick)&&kill.frame_observed!==false),kill=exactKills.find(kill=>kill.id===state.selectedKillId)||exactKills.at(-1)||null;
  const impacts=(kill?.bullet_impacts||[]).filter(impact=>impact.tick===tick&&impact.shooter_index===kill.attacker_index&&pointFromTuple(impact.from)&&pointFromTuple(impact.position));
  const tacticalState=tacticalAt(match,item,tick,model.tickrate),bomb=bombAt(item.tactical?.bomb,tick,model.tickrate,records),healthColor=health=>health<=25?'#f18e95':health<=60?'#e5c384':'#8ad4b7';
  const renderFloor=level=>{
    const labelBoxes=[];let eventLayer='';
  if(!replayShotsAvailable(item)&&state.effectLayers.shots&&impacts.length)eventLayer=impacts.map(impact=>{const from=pointFromTuple(impact.from),to=pointFromTuple(impact.position);const segment=clipRadarSegment(match,from,to,level);if(!segment)return '';const [start,end]=segment;return `<line class="replay-impact-line" x1="${x(start.x)}" y1="${y(start.y)}" x2="${x(end.x)}" y2="${y(end.y)}" stroke="#ffd18a" stroke-width="3"/>${radarPointOnLevel(match,to,level)?`<circle cx="${x(to.x)}" cy="${y(to.y)}" r="4" fill="#ffe1ac"/>`:''}`;}).join('');
  const markers=records.filter(player=>onMap(player)&&radarPointOnLevel(match,player,level)).sort((a,b)=>Number(a.index===ownIndex||a.index===state.radarPlayer)-Number(b.index===ownIndex||b.index===state.radarPlayer)).map(player=>{
    const px=x(player.x),py=y(player.y),color=player.team===3?'#72adf4':player.team===2?'#e8b86a':'#a0aab5',own=player.index===ownIndex,killer=kill?.attacker_index===player.index,victim=exactKills.some(event=>event.victim_index===player.index),name=replayName(match,player.index),focused=state.radarPlayer===player.index,highlight=killer?'#77efb8':victim?'#ff8a8a':focused?'#d1e4f2':null,playerLevel=radarLevel(match,player),carrying=bomb.carrierIndex===player.index&&state.effectLayers.bomb;
    const markerFont=radarLevels(match).length>1?18:13,nameFont=radarLevels(match).length>1?22:15,shortName=name.length>10?name.slice(0,9)+'…':name,labelWidth=shortName.length*nameFont*.57,preferred=[{x:px,y:py-30},{x:px,y:py+46},{x:px+labelWidth/2+22,y:py+4},{x:px-labelWidth/2-22,y:py+4}],position=preferred.find(p=>p.x-labelWidth/2>=5&&p.x+labelWidth/2<=1019&&p.y>=15&&p.y<=1005&&!labelBoxes.some(box=>Math.abs(box.x-p.x)<(box.width+labelWidth)/2+4&&Math.abs(box.y-p.y)<20));
    const labelPosition=position||preferred[0],showName=state.effectLayers.names&&(player.alive||highlight)&&(Boolean(position)||own||focused||killer||victim);if(showName)labelBoxes.push({...labelPosition,width:labelWidth});
    return `<g class="replay-player ${player.alive?'alive':'dead'} ${own?'self-player':''} ${killer?'killer':''} ${victim?'victim':''} ${focused?'is-focused':''}" data-player-index="${player.index}" data-radar-player="${player.index}" role="button" tabindex="0" aria-label="${esc(name)}，${player.health===null?'血量未记录':`${format(player.health)} HP`}"><title>${esc(name)} · ${player.team===3?'CT':player.team===2?'T':'未知阵营'} · ${player.alive?'存活':'已死亡'}${player.health!==null?` · ${format(player.health)} HP`:''}${player.armor!==null?` · 护甲 ${format(player.armor)}`:''}${carrying?' · 携带 C4':''}${playerLevel?` · ${radarLevelLabel(playerLevel)}`:''}</title>${highlight?`<circle cx="${px}" cy="${py}" r="${victim?27:24}" fill="${highlight}" fill-opacity=".08" stroke="${highlight}" stroke-width="2.5"/>`:''}${player.alive?`${number(player.yaw)!==null?`<path d="M${px+11},${py-6}L${px+29},${py}L${px+11},${py+6}Z" fill="${color}" fill-opacity=".72" transform="rotate(${-player.yaw},${px},${py})"/>`:''}${own?`<circle cx="${px}" cy="${py}" r="19" fill="none" stroke="#f2f7fb" stroke-width="2.5"/>`:''}<circle class="replay-marker-body" cx="${px}" cy="${py}" r="${radarLevels(match).length>1?16:13}" fill="${color}" stroke="#0b141e" stroke-width="2.5"/><text class="replay-marker-number" x="${px}" y="${py+markerFont*.35}" fill="#0a1720" font-family="monospace" font-weight="700" font-size="${markerFont}" text-anchor="middle">${player.index+1}</text>${state.effectLayers.health&&player.health!==null?`<rect x="${px-18}" y="${py+24}" width="36" height="4" rx="2" fill="#0b1721" stroke="#344858" stroke-width="1"/><rect x="${px-18}" y="${py+24}" width="${36*Math.max(0,Math.min(100,player.health))/100}" height="4" rx="2" fill="${healthColor(player.health)}"/>${focused?`<text x="${px+24}" y="${py+29}" fill="${healthColor(player.health)}" font-size="12" paint-order="stroke" stroke="#07121c" stroke-width="3">${format(player.health)}</text>`:''}`:''}${carrying?`<g class="replay-carrier-badge"><path d="M${px+12},${py-22}L${px+19},${py-15}L${px+12},${py-8}L${px+5},${py-15}Z" fill="#e8c381" stroke="#101b26" stroke-width="1.8"/><text x="${px+12}" y="${py-12}" fill="#172331" text-anchor="middle" font-size="8" font-weight="700">C</text></g>`:''}`:`<path d="M${px-8},${py-8}L${px+8},${py+8}M${px+8},${py-8}L${px-8},${py+8}" stroke="${victim?'#ff8a8a':color}" stroke-width="3" opacity="${victim?1:.4}"/><text class="replay-dead-number" x="${px+12}" y="${py-12}" fill="${victim?'#ff8a8a':color}" font-size="17" paint-order="stroke" stroke="#07121c" stroke-width="3">${player.index+1}</text>`}${showName?`<text class="replay-player-name" x="${labelPosition.x}" y="${labelPosition.y}" fill="${highlight||color}" font-size="${nameFont}" text-anchor="middle" paint-order="stroke" stroke="#07121c" stroke-width="4" stroke-linejoin="round">${esc(shortName)}</text>`:''}</g>`;
  }).join('');
  const tacticalLayer=renderTacticalLayer(match,item,tick,model.tickrate,x,y,onMap,level,records),bullets=radarShotLayer(match,item,tick,model.tickrate,x,y,level,records),base=radar?`<image class="radar-image" href="/assets/radars/${esc(radarImageName(match,level))}.png" x="0" y="0" width="1024" height="1024" opacity=".72"/><rect width="1024" height="1024" fill="#07121c" opacity=".12"/>`:'<rect width="1024" height="1024" fill="url(#replay-grid)"/>';
  const svg=`<svg viewBox="0 0 1024 1024" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${radarLevels(match).length>1?radarLevelLabel(level):'全员'}位置、血量与弹着连线"><defs><radialGradient id="utility-smoke-fill"><stop stop-color="#b6c8d9" stop-opacity=".27"/><stop offset=".7" stop-color="#a7bfd1" stop-opacity=".2"/><stop offset="1" stop-color="#a7bfd1" stop-opacity=".035"/></radialGradient><radialGradient id="utility-blast-fill"><stop stop-color="#ffd4a4" stop-opacity=".2"/><stop offset=".65" stop-color="#e6a06b" stop-opacity=".07"/><stop offset="1" stop-color="#efbd89" stop-opacity=".015"/></radialGradient><radialGradient id="utility-fire-fill"><stop stop-color="#f6a66a" stop-opacity=".4"/><stop offset=".7" stop-color="#e27e49" stop-opacity=".23"/><stop offset="1" stop-color="#df6e3d" stop-opacity=".02"/></radialGradient><pattern id="replay-grid" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0H0V60" fill="none" stroke="#263d49" stroke-width="1"/></pattern><clipPath id="replay-map-clip"><rect width="1024" height="1024"/></clipPath></defs>${base}<g clip-path="url(#replay-map-clip)">${tacticalLayer}${bullets}${eventLayer}${markers}</g></svg>`;
    return svg.replaceAll('utility-blast-fill',`utility-blast-fill-${level}`).replaceAll('utility-smoke-fill',`utility-smoke-fill-${level}`).replaceAll('utility-fire-fill',`utility-fire-fill-${level}`).replaceAll('replay-grid',`replay-grid-${level}`).replaceAll('replay-map-clip',`replay-map-clip-${level}`);
  };
  $('#path-svg').innerHTML=radarPanels(match,renderFloor,records);
  updateTacticalStatus(match,item,tick,model.tickrate,{...tacticalState,bomb});
  const ct=records.filter(player=>player.team===3&&player.alive).length,t=records.filter(player=>player.team===2&&player.alive).length;$('#replay-ct-alive').textContent=String(ct);$('#replay-t-alive').textContent=String(t);
  $('#replay-roster').innerHTML=[3,2].map(team=>`<div class="replay-roster-team">${records.filter(player=>player.team===team).sort((a,b)=>a.index-b.index).map(player=>`<button type="button" data-radar-player="${player.index}" aria-pressed="${state.radarPlayer===player.index}" class="replay-roster-player ${player.alive?'':'is-dead'} ${player.index===ownIndex?'is-self':''} ${kill?.attacker_index===player.index?'is-killer':''} ${kill?.victim_index===player.index?'is-victim':''} ${team===3?'ct':'t'}" title="${esc(replayName(match,player.index))}${radarLevels(match).length>1&&radarLevel(match,player)?` · ${radarLevelLabel(radarLevel(match,player))}`:''}${player.armor===null?'':` · 护甲 ${format(player.armor)}`}"><b class="roster-player-index" aria-label="地图编号 ${player.index+1}">${player.index+1}</b><i aria-hidden="true">${player.alive?'●':'×'}</i><span class="roster-player-name">${esc(replayName(match,player.index))}${player.index===ownIndex?'<small>我</small>':''}${radarLevels(match).length>1&&radarLevel(match,player)?`<small class="roster-floor">${radarLevel(match,player)==='upper'?'上':'下'}</small>`:''}</span>${bomb.carrierIndex===player.index?'<small class="roster-c4" title="携带 C4">C4</small>':''}${player.alive&&tacticalState.blinds.has(player.index)?'<small class="roster-blind" title="致盲中">✧</small>':''}<span class="roster-vitals"><b style="color:${player.health===null?'#7793a7':healthColor(player.health)}">${player.health===null?'—':format(player.health)}<small> HP</small></b><i class="roster-health-track"><i style="width:${player.health===null?0:Math.max(0,Math.min(100,player.health))}%;background:${player.health===null?'#62798b':healthColor(player.health)}"></i></i></span></button>`).join('')}</div>`).join('');
  $$('#replay-kill-list [data-kill]').forEach(button=>{const selected=button.dataset.kill===(kill?.id||state.selectedKillId);button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});
  $('#replay-event-detail').innerHTML=kill?`<strong><span class="teal-text">${esc(replayName(match,kill.attacker_index))}</span> → <span class="red-text">${esc(replayName(match,kill.victim_index))}</span></strong><span>${esc(weaponName(kill.weapon))}${kill.headshot?' · 爆头':''} · ${preciseStamp(at)}</span><p>${impacts.length?'弹着已记录':'弹着未记录'}</p>`:'<span>点击击杀事件定位</span>';
  updateReplayPhase(item,tick,model.tickrate);updateReplayShotDetail(match,item,tick,model.tickrate);const cursor=$('#replay-shot-cursor');if(cursor){const cx=5+Math.max(0,Math.min(1,(tick-round.start_tick)/Math.max(1,(model.endTick??item.playback_end_tick??item.end_tick??round.end_tick)-round.start_tick)))*710;cursor.setAttribute('d',`M${cx} 1V29`);}
  $('#position-time').textContent=preciseStamp(at);$('#position-scrubber').value=String(index);$('#position-scrubber').setAttribute('aria-valuetext',`回合 ${seconds(at)}，CT ${ct} 人存活，T ${t} 人存活`);$('#path-coordinates').textContent=`Tick ${format(tick,Number.isInteger(tick)?0:1)} · ${index+1} / ${frames.length} 帧`;$('#path-stage').setAttribute('aria-label',`第 ${round.round_number} 回合全员回放，${seconds(at)}，CT ${ct} 人存活，T ${t} 人存活`);
}

function startPlayback(){
  stopPlayback();const match=currentMatch(),round=currentRound(match);if(!match||!round)return;const model=playbackModel(match,round);if(model.frames.length<2)return;
  if(state.positionIndex>=model.frames.length-1)state.positionIndex=0;
  const initialTick=model.frames[state.positionIndex][0],started=performance.now(),key=`${match.match_id}:${round.round_number}:${spatialMode(match,round)}`;state.playing=true;state.selectedKillId=null;
  const button=$('#play-path');if(button){button.textContent='Ⅱ';button.setAttribute('aria-label','暂停回合回放');button.setAttribute('aria-pressed','true');}
  const animate=now=>{if(!state.playing)return;const current=currentMatch(),selected=currentRound(current);if(!current||!selected||`${current.match_id}:${selected.round_number}:${spatialMode(current,selected)}`!==key){stopPlayback();return;}const target=Math.min(model.endTick,initialTick+(now-started)/1000*model.tickrate*state.playbackSpeed),next=frameIndexAtOrBefore(model.frames,target);if(model.live){state.positionIndex=next;updateReplayFrame(match,round,model,target);}else if(next!==state.positionIndex){state.positionIndex=next;updateLegacyPath();}if(target>=model.endTick){stopPlayback();return;}state.timer=requestAnimationFrame(animate);};
  updatePath();state.timer=requestAnimationFrame(animate);
}
function jumpToKill(id){
  stopPlayback();const match=currentMatch(),round=currentRound(match),item=replayRound(match,round),kill=item?.kills?.find(kill=>kill.id===id);if(!kill)return;
  state.spatialMode='replay';state.selectedEffectId=null;state.selectedKillId=id;if(kill.frame_observed===false){showNotice('该击杀时刻缺帧');const detail=$('#replay-event-detail');if(detail)detail.textContent=`${replayName(match,kill.attacker_index)} → ${replayName(match,kill.victim_index)}：击杀时刻缺帧`;return;}const frames=cachedFrames(item),index=frames.findIndex(frame=>frame[0]===kill.tick);
  if(index>=0){state.positionIndex=index;updatePath();}else if(!frames.length){requestReplayDecode(match,round);}else showNotice('该击杀时刻缺帧');
}
function updateLegacyPath(){
  const container=$('#path-svg');if(!container)return;
  const match=currentMatch(),round=currentRound(match);if(!match||!round)return;const mode=spatialMode(match,round);
  const valid=point=>number(point.x)!==null&&number(point.y)!==null;
  const positions=round.positions.filter(valid),all=match.filteredRounds.flatMap(r=>r.positions).filter(valid);
  if(!positions.length){container.innerHTML='<div class="chart-empty" style="height:100%">这个回合没有可用的存活位置采样。</div>';$('#position-time').textContent='—';$('#path-coordinates').textContent='没有位置样本';return;}
  const radar=radarMaps[match.map_name],w=radar?1024:620,h=radar?1024:470,padding=52,unit=radar?1.65:1;
  const positioning=match.analysis?.level3?.positioning||{};
  const scopedPositioning=match.filteredRounds.map(r=>r.analysis?.positioning).filter(Boolean);
  const deaths=scopedPositioning.flatMap(p=>p.death_positions||[]).filter(valid),contacts=scopedPositioning.flatMap(p=>p.engagement_positions||[]).filter(valid),points=[...all,...deaths,...contacts];
  const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
  const spanX=Math.max(1,maxX-minX),spanY=Math.max(1,maxY-minY),scale=Math.min((w-padding*2)/spanX,(h-padding*2)/spanY),offsetX=(w-spanX*scale)/2,offsetY=(h-spanY*scale)/2;
  const x=value=>radar?(value-radar.x)/radar.scale:offsetX+(value-minX)*scale;
  const y=value=>radar?(radar.y-value)/radar.scale:h-offsetY-(value-minY)*scale;
  const onMap=point=>x(point.x)>=0&&x(point.x)<=w&&y(point.y)>=0&&y(point.y)<=h;
  const index=Math.min(Math.max(0,state.positionIndex),positions.length-1),current=positions[index];state.positionIndex=index;
  const tickrate=number(match.provenance?.tickrate)||64,at=firstNumber(current.seconds,(current.tick-round.start_tick)/tickrate);
  const renderFloor=level=>{
    const sameLevel=point=>radarPointOnLevel(match,point,level);
  const floorPath=points=>radarSegmentPath(match,points,level,x,y);
  const path=floorPath(positions),progress=floorPath(positions.slice(0,index+1));
  const allDots=all.filter((point,i)=>i%3===0&&onMap(point)&&sameLevel(point)).map(p=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${1.8*unit}" fill="#57dbc6" opacity=".07"/>`).join('');
  const deathLayer=deaths.filter(point=>onMap(point)&&sameLevel(point)).map(p=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${33*unit}" fill="url(#death-halo)"/><path d="M${x(p.x)-4*unit} ${y(p.y)-4*unit}L${x(p.x)+4*unit} ${y(p.y)+4*unit}M${x(p.x)+4*unit} ${y(p.y)-4*unit}L${x(p.x)-4*unit} ${y(p.y)+4*unit}" stroke="#f7aaa5" stroke-width="${1.5*unit}"/>`).join('');
  const contactLayer=contacts.filter(point=>onMap(point)&&sameLevel(point)).map(p=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${3.2*unit}" fill="${p.type==='damage_received'||p.type==='death'?'#ef8b8b':'#72adf4'}" opacity=".6"><title>${esc({damage_dealt:'造成伤害',damage_received:'受到伤害',kill:'击杀',death:'死亡'}[p.type]||'交战事件')}</title></circle>`).join('');
  const heatCells=(radar?.splitZ?[]:positioning.hotspots||[]).filter(cell=>cell.deaths>0&&onMap(cell)).map(cell=>{const side=radar?cell.size/radar.scale:cell.size*scale;return `<rect x="${x(cell.x)}" y="${y(cell.y+cell.size)}" width="${side}" height="${side}" fill="#e88370" fill-opacity="${Math.min(.42,.08+cell.deaths*.08)}" stroke="#f5ad89" stroke-opacity=".15" stroke-width="1"><title>${cell.deaths} 次死亡 / ${cell.round_visits} 个观测回合访问；${cell.sample_status==='insufficient_sample'?'样本不足':'描述性频率'}</title></rect>`;}).join('');
  const missing=mode==='death'&&!deaths.length?'当前结果未采集精确死亡坐标':mode==='engagement'&&!contacts.length?'当前结果未采集交战事件坐标':'';
  const base=radar?`<image class="radar-image" href="/assets/radars/${esc(radarImageName(match,level))}.png" x="0" y="0" width="1024" height="1024" opacity=".68"/><rect width="1024" height="1024" fill="#07121c" opacity=".16"/>`:`<rect width="${w}" height="${h}" fill="url(#path-grid)"/><line x1="30" y1="${h-29}" x2="63" y2="${h-29}" stroke="#597a8c"/><line x1="30" y1="${h-29}" x2="30" y2="${h-62}" stroke="#597a8c"/><text x="66" y="${h-25}" fill="#597a8c" font-size="11">X</text><text x="26" y="${h-67}" fill="#597a8c" font-size="11">Y</text>`;
  const svg=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><pattern id="path-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#20313c" stroke-width=".5"/></pattern><radialGradient id="point-halo"><stop offset="0" stop-color="#57dbc6" stop-opacity=".4"/><stop offset="1" stop-color="#57dbc6" stop-opacity="0"/></radialGradient><radialGradient id="death-halo"><stop offset="0" stop-color="#ff6853" stop-opacity=".7"/><stop offset=".4" stop-color="#ed9570" stop-opacity=".28"/><stop offset="1" stop-color="#e8a26a" stop-opacity="0"/></radialGradient></defs>${base}${allDots}${mode==='death'?heatCells+deathLayer:mode==='engagement'?contactLayer:''}<path d="${path}" fill="none" stroke="#7ca99a" stroke-width="${2*unit}" stroke-dasharray="${4*unit} ${5*unit}" opacity=".45"/><path d="${progress}" fill="none" stroke="#69f7d5" stroke-width="${2.5*unit}" stroke-linejoin="round" stroke-linecap="round"/>${positions.filter(point=>onMap(point)&&sameLevel(point)).map((p,i)=>`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${(i===0?4:2)*unit}" fill="${p.tick<=current.tick?'#69f7d5':'#7b9e92'}" opacity="${p.tick<=current.tick?'.9':'.5'}"/>`).join('')}${mode==='route'?deaths.filter(point=>onMap(point)&&sameLevel(point)).map(p=>`<path d="M${x(p.x)-4*unit} ${y(p.y)-4*unit}L${x(p.x)+4*unit} ${y(p.y)+4*unit}M${x(p.x)+4*unit} ${y(p.y)-4*unit}L${x(p.x)-4*unit} ${y(p.y)+4*unit}" stroke="#ef8b8b" stroke-width="${1.5*unit}" opacity=".7"/>`).join(''):''}${onMap(current)&&sameLevel(current)?`<g><circle cx="${x(current.x)}" cy="${y(current.y)}" r="${24*unit}" fill="url(#point-halo)"/><circle cx="${x(current.x)}" cy="${y(current.y)}" r="${6*unit}" fill="#69f7d5" stroke="#0c1720" stroke-width="${2*unit}"/><circle cx="${x(current.x)}" cy="${y(current.y)}" r="${10*unit}" fill="none" stroke="#69f7d5" opacity=".6"/></g>`:''}${missing?`<rect x="${w*.1}" y="${h*.81}" width="${w*.8}" height="${34*unit}" fill="#091521e8" rx="6"/><text x="${w/2}" y="${h*.81+21*unit}" fill="#bdcbd6" text-anchor="middle" font-size="${11*unit}">${missing}</text>`:''}</svg>`;
    return svg.replaceAll('path-grid',`path-grid-${level}`).replaceAll('point-halo',`point-halo-${level}`).replaceAll('death-halo',`death-halo-${level}`);
  };
  container.innerHTML=radarPanels(match,renderFloor);
  $('#position-time').textContent=stamp(at);$('#position-time-detail').textContent=seconds(at);$('#position-height').textContent=format(current.z,1);$('#position-place').textContent=current.place||current.place_name||'未提供区域名';$('#path-coordinates').textContent=`X ${format(current.x)}   Y ${format(current.y)}   ·   ${index+1} / ${positions.length}`;$('#position-scrubber').value=String(index);$('#position-scrubber').setAttribute('aria-valuetext',`${seconds(at)}，X ${format(current.x)}，Y ${format(current.y)}`);$('#path-stage').setAttribute('aria-label',`第 ${round.round_number} 回合，第 ${index+1} 个存活采样点，${seconds(at)}，X ${format(current.x)}，Y ${format(current.y)}`);
}

const jobStatus={
  complete:[t('Complete','已完成'),'teal'],
  pending:[t('Queued','排队中'),'muted'],
  retry:[t('Retry pending','待重试'),'t'],
  unavailable:[t('Replay unavailable','录像不可用'),'muted'],
  blocked_auth:[t('Steam sign-in required','需要 Steam 登录'),'red'],
};
const errorLabels={
  download_network_error:t('Could not reach the replay server','录像服务器暂时无法连接'),
  download_connection_reset:t('The replay server reset the connection','录像服务器中断了连接'),
  download_socket_timeout:t('The replay server did not respond in time','等待录像服务器响应超时'),
  replay_url_unavailable:t('Steam has not provided a replay URL','Steam 尚未提供录像地址'),
  gc_url_unavailable:t('Steam has not provided a replay URL','Steam 尚未提供录像地址'),
  match_unavailable:t('Steam has not returned this match','Steam 暂未返回该场比赛'),
  http_404:t('Replay server returned HTTP 404','录像服务器返回 HTTP 404'),
  replay_origin_pending:t('Steam found the match. The official replay file is still unavailable.','Steam 已找到比赛，录像源站尚未提供文件'),
  steam_playing_elsewhere:t('A game is active on Steam','Steam 正在使用游戏会话'),
  steam_refresh_token_missing:t('Steam sign-in is missing from the configuration','缺少 Steam 登录配置'),
  steam_refresh_token_expired:t('Steam sign-in expired','Steam 登录已过期'),
  steam_refresh_token_rejected:t('Steam rejected the current sign-in','Steam 拒绝了当前登录'),
  steam_account_mismatch:t('The Steam session is for a different account','Steam 会话和分析账号不一致'),
  parser_no_live_rounds:t('No complete live rounds were found','未识别到完整有效回合'),
  parser_timeout:t('Replay parsing timed out','录像解析超时'),
  download_timeout:t('Replay download timed out','录像下载超时'),
  manual_url_required:t('A replay source is required','需要补充录像来源'),
};
const syncStatusCopy={
  idle:[t('Ready to sync','等待同步'),t('Sync manually or wait for the next scheduled run.','可以手动同步，也会按项目设置定时运行。'),'idle'],
  dispatching:[t('Submitting','正在提交'),t('Waiting for the sync request receipt.','正在等待同步任务回执。'),'active'],
  queued:[t('Run queued','任务已排队'),t('Waiting for a GitHub Actions runner.','等待 GitHub Actions 分配运行环境。'),'waiting'],
  in_progress:[t('Syncing demos','正在同步'),t('Match data is syncing. You can still browse the current analysis.','正在同步比赛数据，当前分析仍可查看。'),'active'],
  publishing:[t('Updating site data','正在更新网站'),t('Publishing the saved analysis.','正在发布已保存的分析数据。'),'active'],
  unknown:[t('Result unconfirmed','结果待确认'),t('The result could not be confirmed yet.','暂时无法确认运行结果。'),'waiting'],
  cooldown:[t('Waiting to retry','等待重试'),t('The last sync request was too recent.','同步请求间隔过短。'),'waiting'],
  error:[t('Could not read sync status','暂时无法读取同步状态'),t('Check again shortly.','稍后可以重新检查。'),'failed'],
  not_configured:[t('Sync service is not configured','同步服务尚未配置'),t('The last saved sync data is available.','可查看网站上次保存的同步数据。'),'idle'],
};
const syncFailureCopy={
  sync_not_configured:t('This site does not have Demo sync configured.','网站尚未配置同步服务。'),
  github_access_denied:t('GitHub did not authorize reading or starting the sync workflow.','GitHub 未授权读取或运行同步任务。'),
  github_unavailable:t('GitHub is temporarily unavailable.','暂时无法连接 GitHub。'),
  github_rate_limited:t('GitHub has temporarily limited status requests.','GitHub 暂时限制了查询频率。'),
  workflow_unavailable:t('The sync workflow is currently unavailable.','当前同步工作流不可用。'),
  workflow_input_rejected:t('GitHub rejected the sync request.','GitHub 拒绝了本次同步请求。'),
  sign_in_required:t('Sign in to the private workspace to sync demos.','登录私人工作区后即可同步。'),
  sync_state_unavailable:t('The last sync status is temporarily unavailable.','暂时无法读取上次同步状态。'),
};
const syncStepLabels={
  queued:t('Queued','待开始'),
  in_progress:t('In progress','进行中'),
  completed:t('Finished','已结束'),
  skipped:t('Skipped','已跳过'),
  failed:t('Failed','未成功'),
  cancelled:t('Cancelled','已取消'),
};
const activeSyncStatuses=new Set(['dispatching','queued','in_progress','publishing']);
const syncCount=value=>Number.isSafeInteger(value)&&value>=0?value:null;
const syncTime=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?`<time datetime="${esc(value)}">${esc(date(value))}</time>`:'—';
const syncActivityLabels={
  discovering:t('Query recent Steam matches','查询 Steam 最近比赛'),
  resolving:t('Request replay URL from Steam','向 Steam 获取录像地址'),
  connecting:t('Connect to replay server','连接录像服务器'),
  downloading:t('Download demo file','下载 Demo 文件'),
  decompressing:t('Decompress demo file','解压 Demo 文件'),
  validating:t('Check demo format and checksum','检查 Demo 格式与校验值'),
  parsing:t('Parse demo','解析 Demo'),
  analyzing:t('Compute match metrics','计算比赛指标'),
  saving:t('Write statistics and replay shards','写入比赛统计与回放分片'),
  checkpointing:t('Commit saved match data','提交已保存的比赛数据'),
  reporting:t('Generate run report','生成本轮同步报告'),
  retrying:t('Wait to reconnect to replay server','等待再次连接录像服务器'),
  settled:t('Record match result','记录单场结果'),
  finished:t('Save run result','保存本轮结果'),
};
const syncParserLabels={
  start:t('Start parser','启动解析进程'),
  header:t('Read demo header','读取 Demo 文件头'),
  player_info:t('Identify players and tracked account','识别参赛玩家和本人账号'),
  events:t('Extract kill, damage and utility events','提取击杀、伤害与道具事件'),
  positions:t('Read player positions and view angles','读取玩家位置与视角'),
  metrics:t('Compute round performance','计算逐回合表现'),
  all_player_metrics:t('Compute round statistics for all players','计算全员逐回合统计'),
  advanced_metrics:t('Compute advanced match metrics','计算进阶对局指标'),
  crosshair_windows:t('Generate crosshair trace segments','生成准星轨迹片段'),
  mechanics_targets:t('Compute target alignment and stopping metrics','计算目标关联与停步指标'),
  radar_replay:t('Generate tactical radar frames','生成战术雷达帧'),
  tactical_replay:t('Assemble utility and engagement replays','整理道具与交火回放'),
};
const syncJobResultLabels={
  complete:t('Parsed','已解析'),
  verified:t('Replay source verified','回放来源已验证'),
  retry:t('Waiting to retry','等待重试'),
  unavailable:t('Waiting for replay','等待录像'),
  blocked_auth:t('Steam sign-in required','需要 Steam 登录'),
  deferred:t('Deferred','已暂缓'),
};
const activeSyncJobPhases=new Set(['connecting','downloading','decompressing','validating','parsing','analyzing','saving','retrying']);
const syncActivityLabel=activity=>syncParserLabels[activity?.parser_stage]||syncActivityLabels[activity?.phase]||'';
const syncErrorText=code=>typeof code==='string'&&/^[a-z0-9_]{1,64}$/.test(code)?errorLabels[code]||t(`Sync error ${code}`,`同步诊断 ${code}`):'';
function syncBytes(bytes){
  if(bytes>=1024**2)return `${format(bytes/1024**2,1)} MiB`;
  if(bytes>=1024)return `${format(bytes/1024,1)} KiB`;
  return `${format(bytes)} B`;
}

function syncPresentation(view,snapshot){
  const run=view?.run,publication=view?.publication;
  const progress=run&&view.progress?.run_id===run.id?view.progress:null;
  const status=view?.status==='idle'&&run?.status==='completed'?(run.conclusion==='success'?'completed':'failed'):view?.status||'idle';
  const active=activeSyncStatuses.has(status);
  const live=progress?.live?.workflow_run_id===run?.id&&progress?.live?.workflow_run_attempt===run?.run_attempt?progress?.live:null;
  const fromSnapshot=!run&&!active&&!progress?.demo&&['idle','error','not_configured'].includes(status);
  const demo=progress?.demo||(fromSnapshot?snapshot:null);
  const useLive=live&&demo?.checkpoint_state!=='final'&&(live.phase==='finished'||status==='in_progress'&&!live.stale);
  const counts=useLive?{...demo,...live}:demo;
  let [title,detail,tone]=syncStatusCopy[status]||syncStatusCopy.unknown;
  const stage=Array.isArray(progress?.steps)?progress.steps.find(step=>step.state==='in_progress'):null;
  const result=syncResult({...view,status},fromSnapshot?snapshot:null);
  if(result)({title,detail,tone}=result);
  if(view?.error&&syncFailureCopy[view.error])detail=syncFailureCopy[view.error];
  const retryAfter=syncCount(view?.retry_after);
  if(status==='cooldown'&&retryAfter)detail=t(`Try syncing again in ${retryAfter} ${retryAfter===1?'second':'seconds'}.`,`${retryAfter} 秒后可以重新发起同步。`);
  if(status==='in_progress')detail=!live?.stale&&syncActivityLabel(live)||stage?.label||detail;
  const inFlight=useLive&&status==='in_progress'&&activeSyncJobPhases.has(live.phase)&&syncCount(live.job_index)>0;
  return {status,active,title,detail,tone,run,progress,publication,demo,stage,live,counts,inFlight};
}

function syncBar(value,total,label,indeterminate=false){
  const percent=total>0?Math.round(Math.min(value,total)/total*100):0;
  const range=indeterminate?'':` aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="${total}"`;
  return `<div class="sync-meter${indeterminate?' is-indeterminate':''}" role="progressbar" aria-label="${esc(label)}"${range}><i style="--sync-fill:${percent}%"></i></div>`;
}

function syncLiveContent(live,status){
  const label=syncActivityLabel(live);
  if(!live||!label)return '';
  const jobPrefix=typeof live.job_id==='string'&&/^[a-f0-9]{24}$/.test(live.job_id)?live.job_id.slice(0,10):'';
  const match=live.job_index?`${t('Job','任务')} ${live.job_index}${live.selected_this_run>=live.job_index?` / ${live.selected_this_run}`:''}${jobPrefix?` · ${jobPrefix}`:''}`:jobPrefix;
  const detail=[match,live.attempt?t(`Attempt ${live.attempt}`,`第 ${live.attempt} 次尝试`):'',syncErrorText(live.error_code)].filter(Boolean).join(' · ');
  const current=status==='in_progress'&&!live.stale;
  const received=syncCount(live.received_bytes),total=syncCount(live.total_bytes);
  const downloading=current&&live.phase==='downloading';
  const determinate=downloading&&received!==null&&total>0&&received<=total;
  const transferReadout=determinate?`${syncBytes(received)} / ${syncBytes(total)}`
    :received!==null?t(`Received ${syncBytes(received)}`,`已接收 ${syncBytes(received)}`):t('Waiting for download response','等待下载响应');
  const transfer=downloading?`<div class="sync-meter-block"><div class="sync-meter-readout"><span>${t('Replay transfer','录像传输')}</span><strong>${transferReadout}</strong></div>${syncBar(received,total,t('Replay transfer progress','录像文件传输进度'),!determinate)}</div>`:'';
  const retry=live.retry_at?`<small>${t('Retry available','可重试时间')} ${syncTime(live.retry_at)}</small>`:'';
  const prefix=current?t('Current activity','当前工作'):t('Latest activity','最近记录');
  return `<section class="sync-job-live sync-run-queue" aria-label="${prefix}"><span>${prefix} · ${syncTime(live.updated_at)}</span><div class="sync-job-detail"><strong>${esc(label)}</strong>${detail?`<small>${esc(detail)}</small>`:''}${retry}</div>${transfer}</section>`;
}

function syncJobResultsContent(records){
  const items=Array.isArray(records)?records.slice(0,20):[];
  if(!items.length)return '';
  const label=t('Results by match','本轮逐场结果');
  return `<section class="sync-run-queue" aria-label="${label}"><span>${label}</span><ol class="sync-stage-list sync-job-results">${items.map(item=>{
    const state=item.status==='complete'||item.status==='verified'?'completed':item.status==='blocked_auth'?'failed':'skipped';
    const label=syncJobResultLabels[item.status]||t('Result unconfirmed','结果待确认'),error=syncErrorText(item.error_code);
    return `<li data-step-state="${state}"><span class="sync-stage-dot" aria-hidden="true"></span><span class="sync-stage-copy"><strong>${t('Job','任务')} ${format(item.job_index)} · ${esc(label)}</strong><small>${esc(String(item.job_id||'').slice(0,10))}${error?` · ${esc(error)}`:''}${item.retry_at?` · ${t('Earliest retry','最早可重试')} ${syncTime(item.retry_at)}`:''}</small></span></li>`;
  }).join('')}</ol></section>`;
}

function syncActivityHistory(live){
  const rows=Array.isArray(live?.recent)?live.recent.filter(item=>syncActivityLabel(item)).slice(-5).reverse():[];
  if(!rows.length)return '';
  const label=t('Recent activity','最近工作记录');
  return `<section class="sync-run-queue" aria-label="${label}"><span>${label}</span><ol class="sync-stage-list">${rows.map(item=>`<li><span class="sync-stage-dot" aria-hidden="true"></span><span class="sync-stage-copy"><strong>${esc(syncActivityLabel(item))}</strong><small>${syncTime(item.at||item.updated_at)}${item.job_index?` · ${t('Job','任务')} ${format(item.job_index)}`:''}</small></span></li>`).join('')}</ol></section>`;
}

function syncRunContent(view,snapshot,{dialog=false}={}){
  const {status,active,title,detail,tone,run,progress,publication,demo,stage,live,counts,inFlight}=syncPresentation(view,snapshot);
  const attempted=syncCount(counts?.attempted_this_run),deferred=syncCount(counts?.deferred_this_run),selected=syncCount(counts?.selected_this_run);
  const completed=syncCount(counts?.completed_this_run),settled=syncCount(counts?.settled_this_run)??(attempted===null?null:Math.max(0,attempted-(inFlight?1:0))+(deferred||0));
  const shards=syncCount(publication?.staged_count),totalShards=syncCount(publication?.total_shards);
  let meter='';
  if(status==='publishing'&&shards!==null&&totalShards&&shards<=totalShards){
    meter=`<div class="sync-meter-readout"><span>${t('Statistics and replay shards staged','已准备统计与回放分片')}</span><strong>${shards} / ${totalShards}</strong></div>${syncBar(shards,totalShards,t('Shards staged','已准备的分片'))}`;
  }else if(status!=='publishing'&&settled!==null&&selected&&settled<=selected){
    meter=`<div class="sync-meter-readout"><span>${t('Queue progress','队列处理进度')}</span><strong>${settled} / ${selected}</strong></div>${syncBar(settled,selected,t('Jobs processed or deferred in this run','本轮已处理或推迟的任务'))}`;
  }else if(active){
    meter=syncBar(null,null,stage?.label||t('Waiting for sync progress','等待同步进度'),true);
  }
  const stats=[[t('Attempted','已尝试'),attempted],[t('Parsed','已解析'),completed],[t('Deferred','推迟到下轮'),deferred||null]].filter(([,value])=>value!==null);
  const counterHint=!active&&demo?.checkpoint_state==='processing'?`<span class="sync-stale">${t('Last saved checkpoint','最后一个已保存检查点')}</span>`:'';
  const counters=stats.length?`${counterHint}<dl class="sync-run-counts">${stats.map(([label,value])=>`<div><dt>${label}</dt><dd>${format(value)}</dd></div>`).join('')}</dl>`:'';
  const queueCounts=[[t('Queued','已排队'),'pending'],[t('Retry pending','待重试'),'retry'],[t('Waiting for replays','待录像'),'unavailable'],[t('Sign-in required','登录受阻'),'blocked_auth']]
    .map(([label,key])=>({label,key,value:syncCount(progress?.demo?.status_counts?.[key])}))
    .filter(({value})=>value!==null);
  const showQueue=queueCounts.length>0&&(dialog||queueCounts.some(({key,value})=>value!==syncCount(snapshot?.status_counts?.[key])));
  const queue=showQueue?`<div class="sync-run-queue"><span>${t('Job queue','任务队列')}${demo?.last_run_at?` · ${syncTime(demo.last_run_at)}`:''}</span><dl class="sync-run-counts">${queueCounts.map(({label,value})=>`<div><dt>${label}</dt><dd>${format(value)}</dd></div>`).join('')}</dl></div>`:'';
  const steps=Array.isArray(progress?.steps)?progress.steps.slice(0,12):[];
  const timeline=steps.length?`<ol class="sync-stage-list" aria-label="${t('Sync stages','同步阶段')}">${steps.map(step=>{
    const status=Object.hasOwn(syncStepLabels,step.state)?step.state:'queued';
    const ended=status==='completed'||status==='failed';
    const timestamp=ended?step.completed_at:step.started_at;
    return `<li data-step-state="${status}"${status==='in_progress'?' aria-current="step"':''}><span class="sync-stage-dot" aria-hidden="true"></span><span class="sync-stage-copy"><strong>${esc(step.label)}</strong><small>${syncStepLabels[status]}${timestamp?` · ${syncTime(timestamp)}`:''}</small></span></li>`;
  }).join('')}</ol>`:'';
  const runURL=/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/actions\/runs\/[1-9]\d{0,15}$/.test(run?.url||'')?run.url:null;
  const foot=dialog&&runURL?`<a class="sync-run-link" href="${esc(runURL)}" target="_blank" rel="noopener noreferrer">${t('View GitHub Actions run','查看 GitHub Actions 运行')}</a>`:'';
  const time=run?.created_at?`<span>${t('Created','创建')} ${syncTime(run.created_at)}</span>`:demo?.last_run_at?`<span>${t('Last recorded','上次记录')} ${syncTime(demo.last_run_at)}</span>`:'';
  const publicationLabel=publication?.status==='updated'?t('Site snapshot updated','网站快照已更新'):publication?.status==='unchanged'?t('Site snapshot unchanged','网站快照无新版本'):'';
  const settledReport=!active&&progress?.demo?.checkpoint_state==='final';
  const stale=!settledReport&&(view?.progress_stale||view?.read_error||live?.stale)?t('Sync status has not refreshed','同步状态暂未更新'):'';
  const work=settledReport?'':syncLiveContent(live,status);
  const jobs=syncJobResultsContent(progress?.demo?.job_results);
  return `<div class="sync-run" data-sync-tone="${tone}" data-run-active="${active}">
    <div class="sync-run-head"><span class="sync-run-icon" aria-hidden="true"></span><div><${dialog?'h3':'h2'}>${esc(title)}</${dialog?'h3':'h2'}><p>${esc(detail)}</p></div><div class="sync-run-time">${time}${publicationLabel?`<span>${publicationLabel}</span>`:''}${stale?`<span class="sync-stale">${stale}</span>`:''}</div></div>
    ${work}${meter?`<div class="sync-meter-block">${meter}</div>`:''}${counters}${active?'':jobs}${queue}${timeline}${active?jobs:''}${dialog?syncActivityHistory(live):''}${foot}
  </div>`;
}

function describeSyncJob(job,now=Date.now()){
  const status=job.status,error=job.last_error_code,next=Date.parse(job.next_attempt_at||'');
  const retryScheduled=Number.isFinite(next),waiting=retryScheduled&&next>now;
  let [label,tone]=Object.hasOwn(jobStatus,status)?jobStatus[status]:[t('Status unconfirmed','状态待确认'),'muted'];
  let detail=Object.hasOwn(errorLabels,error)?errorLabels[error]:'';
  if(status==='retry')label=waiting?t('Waiting to retry','等待重试'):retryScheduled?t('Eligible for next run','可在下轮重试'):jobStatus.retry[0];
  if(status==='unavailable'&&retryScheduled)label=waiting?t('Waiting for replay','等待录像'):t('Check again next run','下轮重新检查');
  if(status==='unavailable'&&error==='replay_origin_pending')label=t('Waiting for official replay file','等待源站录像');
  if(status==='pending'&&!detail)detail=t('Waiting for the next scheduled sync','等待下次同步调度');
  if(status==='retry'&&error==='steam_playing_elsewhere')label=t('Deferred while Steam is in use','Steam 会话暂缓');
  if(status==='blocked_auth'&&!detail)detail=t('Check the Steam sign-in before syncing again','检查 Steam 登录后再同步');
  if(!detail&&error)detail=/^[a-z0-9_]{1,64}$/.test(error)?t(`Sync error ${error}`,`同步诊断：${error}`):t('No error detail available','暂未提供诊断');
  return {label,tone,detail:detail||'—'};
}

function syncQueueCard(sync){
  const jobs=Array.isArray(sync.unfinished_jobs)?sync.unfinished_jobs:[];
  const rows=jobs.map(job=>{
    const {label,tone,detail}=describeSyncJob(job);
    return `<tr><td class="mono">${esc(String(job.job_id||job.id||'').slice(0,10))}</td><td>${tag(label,tone)}</td><td>${esc(detail)}</td><td>${syncTime(job.last_attempt_at)}</td><td>${syncTime(job.next_attempt_at)}</td></tr>`;
  }).join('');
  const body=rows||`<tr><td colspan="5" class="table-empty">${sync.last_run_at?t('No unfinished jobs in the current snapshot','当前数据未记录未完成任务'):t('No saved queue records','暂无已保存的队列记录')}</td></tr>`;
  const timestamp=sync.last_run_at?`<span class="sync-queue-time">${t('Recorded','队列记录')} ${syncTime(sync.last_run_at)}</span>`:'';
  return `<article class="card no-padding margin-bottom sync-queue"><div class="card-header">${sectionTitle(t('Sync queue','处理队列'),timestamp)}</div><div class="table-scroll"><table class="data-table"><thead><tr><th scope="col">${t('Job','任务')}</th><th scope="col">${t('Status','状态')}</th><th scope="col">${t('Latest result','最近结果')}</th><th scope="col">${t('Last attempt','上次尝试')}</th><th scope="col">${t('Next retry','下次重试')}</th></tr></thead><tbody>${body}</tbody></table></div></article>`;
}

function showSyncProgress(view,{open=false}={}){
  syncProgressView=view;
  const {tone,title,detail,stage,live,status}=syncPresentation(view);
  const note=$('#sync-live-note'),message=$('#sync-live-message');
  if(note&&message){
    const visible=Boolean(view&&view.source!=='background'&&view.status!=='idle');
    note.hidden=!visible;
    note.dataset.syncTone=tone;
    const text=visible?(status==='in_progress'&&(stage?.label||syncActivityLabel(live))?`${title} · ${detail}`:title):'';
    if(message.textContent!==text)message.textContent=text;
  }
  const panel=$('#source-sync-status');
  if(panel)panel.innerHTML=syncRunContent(view,state.data?.sync);
  const announcer=$('#source-sync-announce');
  if(announcer){
    const text=view?.source==='background'?(status==='in_progress'&&(stage?.label||syncActivityLabel(live))?`${title} · ${detail}`:title):'';
    if(announcer.textContent!==text)announcer.textContent=text;
  }
  const receipt=$('#sync-receipt');
  if(receipt&&(receipt.open||open)){
    const body=$('#sync-receipt-body'),focused=body?.contains(document.activeElement)&&document.activeElement?.matches('.sync-run-link');
    if(body)body.innerHTML=syncRunContent(view,state.data?.sync,{dialog:true});
    if(open&&!receipt.open)receipt.showModal();
    else if(focused)$('.sync-run-link',body)?.focus({preventScroll:true});
  }
}

let showSourceCoverage=false;
function sourcesView(includeStatistics=true){
  const sync=state.data.sync||{},counts=sync.status_counts||{};
  const statusPanel=`<section class="sync-center" aria-label="同步运行状态"><span id="source-sync-announce" class="sr-only" role="status"></span><div id="source-sync-status">${syncRunContent(syncProgressView,sync)}</div></section>`;
  const queue=syncQueueCard(sync);
  if(!showSourceCoverage&&!statisticsReady())return statusPanel+queue+
    '<article class="card"><div class="card-header"><h2>数据覆盖与统计方法</h2><button class="button button-quiet" type="button" data-show-coverage>加载全部比赛的详细统计</button></div></article>';
  if(!includeStatistics)return statusPanel+queue+statisticsState(statisticsScopeMatches());
  const d={...state.data,matches:state.data.matches.map(statisticsOverlay)},selected=currentMatch()||d.matches[0],replayGames=d.matches.filter(match=>match.replay?.rounds?.length).length,mechanicsGames=d.matches.filter(match=>match.rounds.some(round=>round.analysis?.level3?.mechanics)).length;
  return `${statusPanel}<div class="data-health-strip"><span>网站快照 <strong>${esc(date(d.generated_at,true))}</strong></span><span>回放 <strong>${replayGames} / ${d.matches.length} 场</strong></span><span>枪法分析 <strong>${mechanicsGames} / ${d.matches.length} 场</strong></span></div><div class="metric-grid five">${[['complete','已解析','mint'],['pending','已排队','blue'],['retry','待重试','orange'],['unavailable','待录像','dim'],['blocked_auth','登录受阻','red']].map(([key,label,tone])=>metricTile(label,format(counts[key]),'','',null,tone)).join('')}</div>
  ${queue}
  <article class="card no-padding margin-bottom"><div class="card-header">${sectionTitle('数据覆盖',`<span class="micro-label">${d.matches.length} MATCHES</span>`)}</div><div class="table-scroll"><table class="data-table"><thead><tr><th>比赛</th><th>时间</th><th class="number">回合</th><th>分析版本</th><th>全员回放</th><th>目标 / 停步 / 连射</th></tr></thead><tbody>${d.matches.map(match=>{const mechanics=collectMechanics(match.rounds.map(round=>({match,round})));return `<tr><td class="primary-cell">${esc(mapName(match.map_name))}</td><td>${esc(matchTime(match))}</td><td class="number">${match.rounds.length}</td><td class="mono">${esc(match.analysis_version||match.analysis?.version||'—')}</td><td>${match.replay?.rounds?.length?tag(`${format(match.replay.sample_hz)} Hz`,'teal'):tag('未采集')}</td><td class="mono">${mechanics.coverage.captured_rounds?`${mechanics.targeting.observed_bursts} / ${mechanics.stopping.eligible_opportunities} / ${mechanics.spray.bursts}`:'未采集'}</td></tr>`;}).join('')}</tbody></table></div></article>
  <div class="analytics-grid two"><article class="card methods-card">${sectionTitle('统计方法')}<dl class="method-list"><dt>ADR</dt><dd>敌方有效 HP 伤害 ÷ 回合数</dd><dt>KAST</dt><dd>击杀 / 助攻 / 存活 / 被补枪任一成立的回合占比</dd><dt>爆头率</dt><dd>爆头击杀 ÷ 总击杀</dd><dt>首发水平角差</dt><dd>伤害关联目标与准星朝向的 XY 夹角</dd><dt>首发水平对齐</dt><dd>首发角差 ≤2° 的有效伤害关联窗口占比</dd><dt>一次 / 二次修正</dt><dd>开枪前 / 后目标相对角差的变化</dd><dt>停步到位率</dt><dd>已观测前序地面移动的首发机会中，连续两帧 ≤10 units/s 的比例</dd><dt>伤害关联率</dt><dd>被同武器敌方伤害事件关联的独立开枪数 ÷ 观测开枪数</dd><dt>视角反向修正</dt><dd>视角俯仰与后坐力角变化反向的区间占比</dd><dt>可见性模型</dt><dd>未提供</dd></dl></article><article class="card">${sectionTitle('源记录',selected?`<span class="micro-label">${esc(mapName(selected.map_name))}</span>`:'')}${selected?provenance(selected):chartEmpty()}</article></div>`;
}

function provenance(match){const p=match.provenance||{};return `<dl class="provenance-list"><dt>地图 / 记录 ID</dt><dd>${esc(mapName(match.map_name))}<br><code>${esc(match.match_id)}</code></dd><dt>比赛时间</dt><dd>${esc(matchTime(match,true))}${match.match_time_verified?' · 已核验':''}</dd><dt>解析时间</dt><dd>${esc(date(match.parsed_at,true))}</dd><dt>解析器</dt><dd>${esc(p.parser||'demoparser2')} ${esc(p.parser_version||'')}</dd><dt>分析版本</dt><dd>${esc(match.analysis?.version||'基础回合分析')}</dd><dt>Tickrate</dt><dd>${format(p.tickrate,1)} tick/s</dd><dt>基础本人路线</dt><dd>每 ${format(p.position_sample_seconds||2)} 秒 · 存活期间</dd><dt>全员回放</dt><dd>${match.replay?.rounds?.length?`${format(match.replay.sample_hz)} Hz · ${match.replay.rounds.length} 回合`:'这份结果尚未采集'}</dd><dt>原始 Demo SHA-256</dt><dd><code>${esc(p.source_sha256||p.sha256||'未提供')}</code></dd><dt>来源</dt><dd>${esc(match.source||'Steam GC')}${p.download_host?` · ${esc(p.download_host)}`:''}</dd></dl>`;}

function selectMatch(id,view='matches'){if(!filteredMatches().some(m=>m.match_id===id))return;stopPlayback();cancelReplayDecode();state.selectedId=id;state.roundNumber=null;state.positionIndex=0;state.selectedKillId=null;state.selectedShotId=null;state.radarTick=null;state.radarPlayer=null;state.selectedEffectId=null;state.aimIndex=state.aimPoint=0;state.aimReference='auto';if(state.view!==view){location.hash=view;navigate(view,true);}else render();}
function selectRound(value){const match=currentMatch();if(!match?.filteredRounds.some(r=>r.round_number===value))return;stopPlayback();cancelReplayDecode();state.roundNumber=value;state.positionIndex=0;state.selectedKillId=null;state.selectedShotId=null;state.radarPlayer=null;state.selectedEffectId=null;state.crosshairIndex=0;render();}
function resetFilters(){state.map='all';state.side='all';state.since='';$('#map-filter').value='all';$('#side-filter').value='all';$('#date-filter').value='';stopPlayback();ensureSelection();render();}
async function reassembleSnapshot(snapshot,signal,onProgress=()=>{}){
  if(snapshot?._cs2_storage?.kind==='workspace'){
    const response=await fetch('/api/dashboard',{credentials:'same-origin',cache:'no-store',signal});
    if(!response.ok)throw Error('读取完整索引失败');
    const index=await response.json();
    if(index?._cs2_storage?.kind!=='match_index'||index._cs2_storage.source_revision!==snapshot._cs2_storage.source_revision||
        index.profile?.steamid64!==snapshot.profile?.steamid64||index.delivery?.content_sha256!==snapshot.delivery?.content_sha256)
      throw Error('数据版本已变化，请刷新后重新导出');
    snapshot=index;
  }
  if(!snapshot||!Array.isArray(snapshot.matches))throw Error('暂无可导出的比赛数据');const matches=[];let count=0;
  for(const match of snapshot.matches){if(signal?.aborted)throw new DOMException('Cancelled','AbortError');const full=match.detail_ref?await fetchMatchDetail(match,signal):match;matches.push(full);onProgress(++count,snapshot.matches.length);}
  const full={...snapshot,matches};delete full._cs2_storage;delete full.delivery;return full;
}
function downloadExport(body,type,filename){const url=URL.createObjectURL(new Blob([body],{type})),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function exportData(kind){
  if(kind==='json'){
    if(exportController)return;const snapshot=rawDashboardSnapshot||state.data,controller=new AbortController();exportController=controller;const button=$('#export-json'),label=button.textContent;button.disabled=true;button.textContent='正在准备完整数据…';button.setAttribute('aria-busy','true');const timeout=setTimeout(()=>controller.abort(),180000);
    try{const full=await reassembleSnapshot(snapshot,controller.signal,(done,total)=>{button.textContent=`正在导出 ${done} / ${total}`;});downloadExport(JSON.stringify(full),'application/json;charset=utf-8','cs2-demo-analysis.json');}
    catch(error){showNotice(error.name==='AbortError'?'导出超时，请重试':error.message||'完整数据导出失败，请重试','error');}
    finally{clearTimeout(timeout);if(exportController===controller)exportController=null;button.disabled=false;button.removeAttribute('aria-busy');button.textContent=label;}return;
  }
  const scope=currentScope(),headers=['match_id','map','match_time','side','round','won','kills','deaths','assists','damage','headshot_kills','kast','opening_kill','opening_death','survived','traded'],rows=scope.matches.flatMap(match=>match.filteredRounds.map(round=>[match.match_id,match.map_name,match.match_time_verified?match.match_started_at:'',round.side,round.round_number,round.won,round.kills,round.deaths,round.assists,round.damage,round.headshot_kills,round.kast,round.opening_kill,round.opening_death,round.survived,round.traded])),cell=value=>`"${String(value??'').replace(/"/g,'""').replace(/^[=+@-]/,"'$&")}"`,body='\ufeff'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n');downloadExport(body,'text/csv;charset=utf-8','cs2-demo-rounds.csv');
}

document.addEventListener('click',event=>{
  const agentSection=event.target.closest('[data-coach-section]');if(agentSection){runCoachSection(agentSection.dataset.coachSection);return;}
  if(event.target.closest('[data-show-coverage]')){showSourceCoverage=true;render();return;}
  if(event.target.closest('[data-retry-statistics]')){statisticsError=null;render();return;}
  const retryMatch=event.target.closest('[data-retry-match]');if(retryMatch){matchDetailErrors.delete(detailKey(indexedMatch(retryMatch.dataset.retryMatch)?.detail_ref));render();return;}
  if(event.target.closest('[data-retry-aim]')){const clip=selectedAimWindow();if(clip?.trajectory_source)aimTrajectoryErrors.delete(clip.trajectory_source);updateAimFrame(clip);return;}
  if(event.target.closest('[data-retry-shots]')){const item=replayRound(currentMatch(),currentRound());if(item)replayShotErrors.delete(item);updatePath();return;}
  if(event.target.closest('[data-aim-open-replay]')){const clip=selectedAimWindow();if(clip){const tick=clip.points[state.aimPoint]?.tick??clip.tick;selectMatch(clip.match_id,'replay');state.roundNumber=clip.round_number;coachReplayTarget={match_id:clip.match_id,round_number:clip.round_number,tick};render();}return;}
  const aimView=event.target.closest('[data-aim-view]');if(aimView){stopAimPlayback();rememberAimView(selectedAimWindow(),aimView.dataset.aimView);$$('[data-aim-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.aimView===state.aimView)));updateAimFrame();return;}
  const radarPlayer=event.target.closest('[data-radar-player]');if(radarPlayer){const index=Number(radarPlayer.dataset.radarPlayer);state.radarPlayer=state.radarPlayer===index?null:index;updatePath();return;}
  const shotStep=event.target.closest('[data-replay-shot-step]');if(shotStep){const match=currentMatch(),round=currentRound(match),item=replayRound(match,round),shots=replayShots(item),model=playbackModel(match,round),tick=model.frames[state.positionIndex]?.[0]??round.start_tick,index=shots.findIndex(shot=>shot.id===state.selectedShotId),next=index>=0?Math.max(0,Math.min(shots.length-1,index+Number(shotStep.dataset.replayShotStep))):Number(shotStep.dataset.replayShotStep)>0?shots.findIndex(shot=>shot.tick>=tick):Math.max(0,shots.findLastIndex(shot=>shot.tick<=tick));if(shots[next])jumpToShot(shots[next].id);return;}
  const shot=event.target.closest('[data-replay-shot]');if(shot){jumpToShot(shot.dataset.replayShot);return;}

  const go=event.target.closest('[data-go-view]');if(go){location.hash=go.dataset.goView;navigate(go.dataset.goView);return;}
  const tactical=event.target.closest('[data-tactical-id]');if(tactical){jumpToTactical(Number(tactical.dataset.tacticalTick),tactical.dataset.tacticalId);return;}
  const layer=event.target.closest('[data-tactical-layer]');if(layer){state.effectLayers[layer.dataset.tacticalLayer]=!state.effectLayers[layer.dataset.tacticalLayer];layer.setAttribute('aria-pressed',String(state.effectLayers[layer.dataset.tacticalLayer]));updatePath();return;}
  const aimStep=event.target.closest('[data-aim-step]');if(aimStep){stopPlayback();state.aimIndex=Math.max(0,state.aimIndex+Number(aimStep.dataset.aimStep));state.aimPoint=0;state.aimReference='auto';render();return;}
  const aimTick=event.target.closest('[data-aim-tick]');if(aimTick){stopAimPlayback();const clip=selectedAimWindow();if(clip){rememberAimView(clip,state.aimView);const tick=Number(aimTick.dataset.aimTick),index=clip.points.findIndex(point=>point.tick>=tick);state.aimPoint=index>=0?index:clip.points.length-1;updateAimFrame(clip);}return;}
  if(event.target.closest('#play-aim')){if(state.aimPlaying)stopAimPlayback();else startAimPlayback();return;}
  const labtab=event.target.closest('[data-lab-tab]');if(labtab){state.labTab=labtab.dataset.labTab;render();return;}
  const labscope=event.target.closest('[data-lab-scope]');if(labscope){state.labScope=labscope.dataset.labScope;state.labWeapon='all';state.targetIndex=state.stopIndex=state.sprayIndex=state.aimIndex=state.aimPoint=0;state.aimReference='auto';render();return;}
  const labweapon=event.target.closest('[data-lab-weapon]');if(labweapon){state.labWeapon=labweapon.dataset.labWeapon;state.targetIndex=state.stopIndex=state.sprayIndex=state.aimIndex=state.aimPoint=0;state.aimReference='auto';render();return;}
  const trend=event.target.closest('[data-trend]');if(trend){state.trendMetric=trend.dataset.trend;render();return;}
  const mapFilter=event.target.closest('[data-filter-map]');if(mapFilter){state.map=mapFilter.dataset.filterMap;$('#map-filter').value=state.map;state.roundNumber=null;render();return;}
  const target=event.target.closest('[data-target-index]');if(target){state.targetIndex=Number(target.dataset.targetIndex);render();return;}
  const stop=event.target.closest('[data-stop-index]');if(stop){state.stopIndex=Number(stop.dataset.stopIndex);render();return;}
  const spray=event.target.closest('[data-spray-index]');if(spray){state.sprayIndex=Number(spray.dataset.sprayIndex);render();return;}
  const replay=event.target.closest('[data-open-replay]');if(replay){selectMatch(replay.dataset.openReplay,'replay');if(replay.dataset.roundTarget)selectRound(Number(replay.dataset.roundTarget));return;}
  const nav=event.target.closest('[data-view]');if(nav){navigate(nav.dataset.view,true);return;}
  const match=event.target.closest('[data-open-match]');if(match){selectMatch(match.dataset.openMatch);return;}
  const spatial=event.target.closest('[data-spatial]');if(spatial){state.spatialMode=spatial.dataset.spatial;state.positionIndex=0;state.selectedKillId=null;stopPlayback();cancelReplayDecode();render();return;}
  const round=event.target.closest('[data-round]');if(round){selectRound(Number(round.dataset.round));return;}
  const evidence=event.target.closest('[data-evidence]');if(evidence){const match=evidence.dataset.evidence.match(/^(.+):r(\d+)$/);if(match){selectMatch(match[1]);selectRound(Number(match[2]));}return;}
  if(event.target.closest('[data-action="reset"]')){resetFilters();return;}
  const kill=event.target.closest('[data-kill]');if(kill){jumpToKill(kill.dataset.kill);return;}
  if(event.target.closest('[data-retry-replay]')){const item=replayRound(currentMatch(),currentRound());if(item)replayErrors.delete(item);updatePath();return;}
  const play=event.target.closest('#play-path');if(play){if(state.playing)stopPlayback();else startPlayback();return;}
});
document.addEventListener('change',event=>{if(event.target.id==='replay-shot-select'){jumpToShot(event.target.value);return;}if(event.target.id==='aim-reference'){state.aimReference=event.target.value;render();return;}if(event.target.id==='aim-outcome'){state.aimOutcome=event.target.value;state.aimIndex=state.aimPoint=0;state.aimReference='auto';render();return;}if(event.target.id==='aim-speed'){const resume=state.aimPlaying;stopAimPlayback();state.aimSpeed=Number(event.target.value);if(resume)startAimPlayback();return;}if(event.target.id==='lab-weapon'){state.labWeapon=event.target.value;state.targetIndex=state.stopIndex=state.sprayIndex=state.aimIndex=state.aimPoint=0;state.aimReference='auto';render();return;}if(event.target.dataset.burstKind){state[({target:'targetIndex',stop:'stopIndex',spray:'sprayIndex',aim:'aimIndex'})[event.target.dataset.burstKind]]=Number(event.target.value);if(event.target.dataset.burstKind==='aim'){state.aimPoint=0;state.aimReference='auto';}render();return;}if(event.target.id==='playback-speed'){const resume=state.playing;stopPlayback();state.playbackSpeed=Number(event.target.value);if(resume)startPlayback();return;}if(event.target.id==='crosshair-window'){state.crosshairIndex=Number(event.target.value);render();return;}if(event.target.matches('.match-selector'))selectMatch(event.target.value,state.view);});
document.addEventListener('input',event=>{if(event.target.id==='aim-scrubber'){stopAimPlayback();rememberAimView(selectedAimWindow(),'angles');state.aimPoint=Number(event.target.value);updateAimFrame();return;}if(event.target.id==='position-scrubber'){stopPlayback();state.selectedKillId=null;state.selectedShotId=null;state.positionIndex=Number(event.target.value);const play=$('#play-path');if(play){play.textContent='▶';play.setAttribute('aria-label','播放位置采样');}updatePath();}});
document.addEventListener('keydown',event=>{if(event.target.matches('.data-point,.plot-point,[data-radar-player],[data-replay-shot]')&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));}if(event.target.matches('[data-lab-tab]')&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const keys=['playback','targeting','stopping','spray','weapons'],index=keys.indexOf(state.labTab);state.labTab=event.key==='Home'?keys[0]:event.key==='End'?keys.at(-1):keys[(index+(event.key==='ArrowRight'?1:keys.length-1))%keys.length];render();document.getElementById('lab-tab-'+state.labTab).focus();}});
$('#map-filter').addEventListener('change',event=>{state.map=event.target.value;state.targetIndex=state.stopIndex=state.sprayIndex=state.aimIndex=state.aimPoint=0;state.aimReference='auto';stopPlayback();cancelReplayDecode();state.selectedKillId=null;state.roundNumber=null;state.positionIndex=0;render();});
$('#side-filter').addEventListener('change',event=>{state.side=event.target.value;state.targetIndex=state.stopIndex=state.sprayIndex=state.aimIndex=state.aimPoint=0;state.aimReference='auto';stopPlayback();cancelReplayDecode();state.selectedKillId=null;state.roundNumber=null;state.positionIndex=0;render();});
$('#date-filter').addEventListener('change',event=>{state.since=event.target.value;state.targetIndex=state.stopIndex=state.sprayIndex=state.aimIndex=state.aimPoint=0;state.aimReference='auto';stopPlayback();cancelReplayDecode();state.selectedKillId=null;state.roundNumber=null;state.positionIndex=0;render();});
$('#reset-filters').addEventListener('click',resetFilters);$('#retry-button').addEventListener('click',loadData);$('#export-button').addEventListener('click',()=>exportData('csv'));$('#export-json').addEventListener('click',()=>exportData('json'));
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)||'overview'));
document.addEventListener('visibilitychange',()=>{watchSyncProgress();if(document.hidden){stopPlayback();const button=$('#play-path');if(button){button.textContent='▶';button.setAttribute('aria-label','播放位置采样');}}});
mountLocale();
syncController=mountSync({button:$('#refresh-button'),resultButton:$('#sync-result-button'),reload:loadData,showProgress:showSyncProgress});
navigate(location.hash.slice(1)||'overview');
loadData();
