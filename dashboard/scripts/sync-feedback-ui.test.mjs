import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {syncResult} from '../ui/sync.js';

const app=await fs.readFile(new URL('../ui/app.js',import.meta.url),'utf8');
const source=(start,end)=>app.slice(app.indexOf(start),app.indexOf(end));
const rendering=(locale,t)=>vm.runInNewContext(
  source('const $ =','const weaponNames =')+
  source('const jobStatus=','function showSyncProgress')+
  '\n({syncRunContent,describeSyncJob})',
  {syncResult,locale,t},
);
const {syncRunContent,describeSyncJob}=rendering('en',english=>english);

const run={id:'101',status:'in_progress',created_at:'2026-11-21T14:00:00Z'};
const phase={id:'process',label:'Download and parse demos',state:'in_progress',started_at:'2026-11-21T14:03:00Z'};

test('the batch bar counts only confirmed attempts and deferrals with a known denominator',()=>{
  const activity={status:'in_progress',run,progress:{run_id:run.id,steps:[phase],demo:{
    attempted_this_run:2,completed_this_run:1,deferred_this_run:1,selected_this_run:8,
    status_counts:{pending:4,retry:2,unavailable:1,blocked_auth:0},last_run_at:'2026-11-21T14:05:00Z',
  }}};
  const markup=syncRunContent(activity);
  assert.match(markup,/aria-valuenow="3" aria-valuemin="0" aria-valuemax="8"/);
  assert.match(markup,/aria-current="step"[^>]*>.*Download and parse demos/);
  assert.match(markup,/<dt>Parsed<\/dt><dd>1<\/dd>/);
  assert.match(markup,/Job queue · <time/);
  assert.match(markup,/<dt>Retry pending<\/dt><dd>2<\/dd>/);
  assert.doesNotMatch(markup,/is-indeterminate/);
  const matchingSnapshot={status_counts:activity.progress.demo.status_counts};
  assert.doesNotMatch(syncRunContent(activity,matchingSnapshot),/Job queue/);
  assert.match(syncRunContent(activity,matchingSnapshot,{dialog:true}),/Job queue/);
});

test('new and uncorrelated runs never inherit an older result or fabricate a percentage',()=>{
  const saved={run_outcome:'waiting_for_replays',attempted_this_run:5,completed_this_run:0};
  const idle=syncRunContent({status:'idle',source:'background'},saved);
  assert.match(idle,/Last sync · Waiting for replays/);

  const starting=syncRunContent({status:'queued'},saved);
  assert.match(starting,/Run queued/);
  assert.match(starting,/is-indeterminate/);
  assert.doesNotMatch(starting,/aria-valuenow|Last sync · Waiting for replays|Attempted/);

  const unrelated=syncRunContent({status:'in_progress',run,progress:{
    run_id:'100',steps:[phase],demo:{attempted_this_run:5,selected_this_run:5},
  }});
  assert.match(unrelated,/is-indeterminate/);
  assert.doesNotMatch(unrelated,/aria-valuenow|Download and parse demos/);
});

test('publication shows real shard counts and preserves a non-successful Demo result',()=>{
  const publishing=syncRunContent({status:'publishing',run,publication:{status:'publishing',staged_count:9,total_shards:14}});
  assert.match(publishing,/aria-valuenow="9" aria-valuemin="0" aria-valuemax="14"/);
  const terminal={status:'completed',run:{...run,status:'completed',conclusion:'success',url:'https://github.com/example/private/actions/runs/101'},progress_stale:true,progress:{
    run_id:run.id,steps:[{...phase,state:'completed'}],demo:{checkpoint_state:'final',run_outcome:'waiting_for_replays',attempted_this_run:4,completed_this_run:0},
  }};
  const markup=syncRunContent(terminal,null,{dialog:true});
  assert.match(markup,/<h3>Waiting for replays<\/h3>/);
  assert.doesNotMatch(markup,/Sync status has not refreshed/);
  assert.match(markup,/<dt>Parsed<\/dt><dd>0<\/dd>/);
  assert.match(markup,/href="https:\/\/github\.com\/example\/private\/actions\/runs\/101"/);
  assert.doesNotMatch(markup,/aria-valuenow|Sync completed/);
});

test('queued, backoff, due, unavailable and authentication rows have separate labels',()=>{
  const past=Date.parse('2026-11-21T14:00:00Z');
  const future='2026-11-21T14:30:00Z';
  assert.equal(describeSyncJob({status:'pending'},past).label,'Queued');
  assert.equal(describeSyncJob({status:'retry',next_attempt_at:future},past).label,'Waiting to retry');
  assert.equal(describeSyncJob({status:'retry',next_attempt_at:future},past+3600000).label,'Eligible for next run');
  assert.equal(describeSyncJob({status:'unavailable',last_error_code:'http_404',next_attempt_at:future},past).label,'Waiting for replay');
  assert.equal(describeSyncJob({status:'retry',last_error_code:'steam_playing_elsewhere'},past).label,'Deferred while Steam is in use');
  assert.equal(describeSyncJob({status:'blocked_auth',last_error_code:'steam_refresh_token_expired'},past).detail,'Steam sign-in expired');
});

test('GitHub completion alone has a neutral result and cannot inherit an older or intermediate checkpoint',()=>{
  const terminal={status:'completed',run:{...run,status:'completed',conclusion:'success'}};
  const previous={run_outcome:'ok',completed_this_run:12};
  assert.match(syncRunContent(terminal,previous),/Workflow ended · Replay result unconfirmed/);
  assert.doesNotMatch(syncRunContent(terminal,previous),/Parsed 12 demos|data-sync-tone="success"/);
  for(const checkpoint_state of [undefined,'processing']){
    const demo={checkpoint_state,run_outcome:'partial',completed_this_run:2};
    const markup=syncRunContent({...terminal,progress:{run_id:run.id,steps:[],demo}});
    assert.match(markup,/Workflow ended · Replay result unconfirmed/);
    assert.doesNotMatch(markup,/Partial sync|data-sync-tone="success"/);
  }
});

test('final match results distinguish new analyses, zero results, mixed outcomes, authentication and publication failures',()=>{
  const terminal={status:'completed',run:{...run,status:'completed',conclusion:'success'}};
  const render=(outcome,count,overrides={})=>syncRunContent({...terminal,progress:{run_id:run.id,steps:[],demo:{
    checkpoint_state:'final',run_outcome:outcome,completed_this_run:count,
  }},...overrides});
  assert.match(render('ok',3),/Parsed 3 demos/);
  assert.match(render('ok',0),/No new demos/);
  assert.match(render('partial',2),/Parsed 2 demos · Partial sync/);
  assert.match(render('blocked_auth',0,{status:'failed'}),/Steam sign-in required/);
  assert.match(render('ok',3,{status:'failed'}),/Parsed 3 demos · Workflow failed/);
  assert.match(render('ok',3,{status:'publication_failed'}),/Site data update failed/);
  assert.match(render('ok',3,{status:'publication_failed'}),/Parsed 3 demos\. The site still shows the previous data/);
});

test('real downloader bytes and parser stage are shown with a same-attempt job and a bounded history',()=>{
  const job_id='f'.repeat(24);
  const live={workflow_run_id:run.id,workflow_run_attempt:1,job_id,job_index:2,selected_this_run:5,attempted_this_run:2,attempt:1,
    phase:'downloading',received_bytes:2**20,total_bytes:2**22,updated_at:phase.started_at,
    recent:[{phase:'connecting',at:phase.started_at,job_index:2}]};
  const view={status:'in_progress',run:{...run,run_attempt:1},progress:{run_id:run.id,steps:[phase],live}};
  const markup=syncRunContent(view,null,{dialog:true});
  assert.match(markup,/Download demo file/);
  assert.match(markup,/Job 2 \/ 5/);
  assert.match(markup,/1\.0 MiB \/ 4\.0 MiB/);
  assert.match(markup,/aria-valuenow="1048576" aria-valuemin="0" aria-valuemax="4194304"/);
  assert.match(markup,/aria-label="Jobs processed or deferred in this run" aria-valuenow="1" aria-valuemin="0" aria-valuemax="5"/);
  assert.match(markup,/Connect to replay server/);
  const parsing={...view,progress:{...view.progress,live:{...live,phase:'parsing',parser_stage:'events'}}};
  assert.match(syncRunContent(parsing),/Extract kill, damage and utility events/);
  assert.doesNotMatch(syncRunContent(parsing),/1\.0 MiB \/ 4\.0 MiB/);
  const outdated={...view,run:{...view.run,run_attempt:2}};
  assert.doesNotMatch(syncRunContent(outdated),/1\.0 MiB \/ 4\.0 MiB/);
});

test('verified attempt receipts label known task-specific outcomes and earliest retry',()=>{
  const job_id='e'.repeat(24);
  const result={status:'completed',progress_stale:true,run:{...run,run_attempt:1,status:'completed',conclusion:'success'},progress:{run_id:run.id,steps:[phase],
    demo:{checkpoint_state:'final',run_outcome:'waiting_for_replays',completed_this_run:0,
      job_results:[{job_id,job_index:1,status:'unavailable',error_code:'http_404',retry_at:phase.started_at}]}}};
  const markup=syncRunContent(result,null,{dialog:true});
  assert.match(markup,/Results by match/);
  assert.match(markup,/Job 1 · Waiting for replay/);
  assert.match(markup,/HTTP 404.*Earliest retry/);
  assert.doesNotMatch(markup,/Sync status has not refreshed/);
  assert.ok(markup.indexOf('Results by match')<markup.indexOf('Sync stages'));
});

test('an official origin object missing for a recent match is an actionable wait',()=>{
  const record={job_id:'e'.repeat(24),job_index:1,status:'unavailable',error_code:'replay_origin_pending',retry_at:phase.started_at};
  const result={status:'completed',run:{...run,run_attempt:1,status:'completed',conclusion:'success'},progress:{run_id:run.id,steps:[phase],
    demo:{checkpoint_state:'final',run_outcome:'waiting_for_replays',completed_this_run:0,job_results:[record]}}};
  const markup=syncRunContent(result,null,{dialog:true});
  assert.match(markup,/Waiting for official replay files/);
  assert.match(markup,/Found 1 match whose replay files are still unavailable at the source/);
  assert.match(markup,/Earliest retry/);
  assert.equal(describeSyncJob({...record,last_error_code:record.error_code}).label,'Waiting for official replay file');
});

test('the optional Chinese interface localizes current activity and retry labels',()=>{
  const chinese=rendering('zh-CN',(_english,chinese)=>chinese);
  const markup=chinese.syncRunContent({status:'queued',run},null,{dialog:true});
  assert.match(markup,/<h3>任务已排队<\/h3>/);
  assert.match(markup,/aria-label="等待同步进度"/);
  assert.equal(chinese.describeSyncJob({status:'unavailable',last_error_code:'replay_origin_pending'}).label,'等待源站录像');
});
