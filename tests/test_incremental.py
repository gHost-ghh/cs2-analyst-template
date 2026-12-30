"""Fast-path and rollback regressions, independent of private fixtures."""
from datetime import datetime, timezone, timedelta
import hashlib
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

from cs2demo.pipeline import due, mark_failure, reusable_snapshot, run_pipeline
from cs2demo.shards import canonical_bytes, git_blob_sha, snapshot_identity, snapshot_parts
from tests.test_demo_pipeline import SID, CODE, fake_parse, MAGIC


class IncrementalTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.reports = self.root / "reports"
        self.data = self.root / "data"
        self.discovery = {"status": "discovered", "newly_queued": 0}

    def seed(self):
        replay = self.root / "demo.dem"
        replay.write_bytes(MAGIC + b"sample")
        self.data.mkdir()
        (self.data / "gc_discovery.json").write_text(json.dumps(self.discovery))
        with patch.dict(os.environ, {}, clear=True):
            run_pipeline(self.root, SID, code=CODE, local_demo=replay, parser=fake_parse, incremental=True)
        return json.loads((self.data / "demo_jobs.json").read_text())

    def test_idle_discovery_preserves_index_without_raw_files_and_records_real_manual_receipt(self):
        self.seed()
        before = (self.reports / "dashboard.index.json").read_bytes()
        (self.data / "demo_matches").rename(self.root / "absent")
        publisher = Mock()
        with patch.dict(os.environ, {"STEAM_REFRESH_TOKEN": "test", "GITHUB_ACTIONS":"true",
                                     "GITHUB_EVENT_NAME":"workflow_dispatch", "GITHUB_RUN_ID":"999",
                                     "GITHUB_RUN_ATTEMPT":"2"}, clear=True), \
             patch("cs2demo.pipeline.discover_recent_codes", return_value=self.discovery), \
             patch("cs2demo.dashboard.generate_dashboard", side_effect=AssertionError("unexpected rebuild")):
            result = run_pipeline(self.root, SID, incremental=True, checkpoint_publisher=publisher)
        publisher.hydrate_history.assert_not_called()
        self.assertEqual((result["run_outcome"], result["matches_analyzed"]), ("idle", 1))
        self.assertEqual((self.reports / "dashboard.index.json").read_bytes(), before)
        status = json.loads((self.reports / "demo_status.json").read_text())
        self.assertEqual((status["workflow_run_id"],status["workflow_run_attempt"],status["attempted_this_run"]), ("999",2,0))

    def test_queue_or_revision_changes_and_partial_reports_require_repair(self):
        state = self.seed()
        def reusable():
            return reusable_snapshot(self.reports, state, SID, self.discovery, True)
        self.assertIsNotNone(reusable())
        self.assertIsNone(reusable_snapshot(self.reports,state,SID,{"status":"expired"},True))
        self.assertIsNone(reusable_snapshot(self.reports,state,SID,{"status":"discovered","newly_queued":1},True))
        job = next(iter(state["jobs"].values()))
        job["status"] = "retry"
        self.assertIsNone(reusable())
        job["status"] = "complete"
        job["parsed_at"] = "different"
        self.assertIsNone(reusable())
        state = json.loads((self.data / "demo_jobs.json").read_text())
        (self.reports / "demo_status.json").write_text('{"checkpoint_state":"processing"}')
        self.assertIsNone(reusable())

    def test_stale_404_slows_down_without_retiring_job_or_blocking_explicit_retry(self):
        now = datetime.now(timezone.utc)
        for age, days in ((45,30),(10,1)):
            job = dict(source="steam_gc", match_started_at=(now-timedelta(days=age)).isoformat(),
                       attempts=64, acquisition_failure_streak=7, acquisition_failure_kind="publication")
            mark_failure(job,"http_404",now,status="unavailable")
            self.assertEqual(datetime.fromisoformat(job["next_attempt_at"]),now+timedelta(days=days))
            self.assertFalse(due(job,now))
            self.assertTrue(due(job,now,True))
            self.assertTrue(due(job,now+timedelta(days=days)))

    def test_incremental_hash_matches_canonical_export(self):
        for matches in ([], [{"name":"测量 🎮","f":-2.1e-7,"b":None},{"lines":"a\nb"}]):
            value = {"matches":matches, "z":False, "a":{"deep":[True,0.1]}}
            raw = canonical_bytes(value)+b"\n"
            self.assertEqual(b"".join(snapshot_parts(value))+b"\n", raw)
            self.assertEqual(snapshot_identity(value), {"source_revision":git_blob_sha(raw),
                "report_sha256":hashlib.sha256(raw).hexdigest(),"report_bytes":len(raw)})
