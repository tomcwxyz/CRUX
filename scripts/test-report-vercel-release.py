import importlib.util
import pathlib
import unittest
spec=importlib.util.spec_from_file_location("report_vercel",pathlib.Path(__file__).with_name("report-vercel-release.py"))
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
class ReleaseTest(unittest.TestCase):
    def test_ready_production(self):
        d={"id":"dpl_a","projectId":"prj_a","target":"production","readyState":"READY","ready":1796933636366,"meta":{"githubCommitSha":"a"*40}}
        r=m.release_from_deployment(d,"prj_a")
        self.assertEqual(r["commit_sha"],"a"*40)
        self.assertEqual(r["release_ref"],"dpl_a")
        for bad in [{"target":"preview"},{"readyState":"BUILDING"},{"projectId":"prj_b"},{"ready":None},{"meta":{}},{"aliasError":{"code":"error"}}]:
            with self.assertRaises(ValueError):
                m.release_from_deployment({**d,**bad},"prj_a")
if __name__=="__main__":
    unittest.main()
