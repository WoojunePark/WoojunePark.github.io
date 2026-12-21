"""Tests for the optional bilingual homepage."""
import json
import unittest

from build import ROOT, build, timeline_html


class TimelineTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((ROOT / "data/cv.json").read_text(encoding="utf-8"))
        self.data.pop("timeline", None)

    def test_only_home_changes(self):
        plain = dict(build(self.data))
        self.assertNotIn("timeline.js", plain.pop("index.html"))
        self.data["timeline"] = [{"id": "example", "fields": ["AI"], "title": "</script><script>"}]
        enhanced = dict(build(self.data))
        home = enhanced.pop("index.html")
        self.assertEqual(plain, enhanced)
        self.assertRegex(home, r'src="assets/three\.min\.js\?v=[0-9a-f]{10}"')
        self.assertRegex(home, r'src="assets/studio\.js\?v=[0-9a-f]{10}"')
        self.assertLess(home.index("assets/three.min.js?"), home.index("assets/studio.js?"))
        self.assertRegex(home, r'src="assets/scenes\.js\?v=[0-9a-f]{10}"')
        self.assertLess(home.index("assets/studio.js?"), home.index("assets/scenes.js?"))
        self.assertLess(home.index("assets/scenes.js?"), home.index("assets/timeline.js?"))
        self.assertRegex(home, r'src="assets/timeline\.js\?v=[0-9a-f]{10}"')
        self.assertRegex(home, r'href="assets/timeline\.css\?v=[0-9a-f]{10}"')
        self.assertIn("application/ld+json", home)
        self.assertNotIn("</script><script>", home)
        self.assertIn(r"\u003c/script>", home)
        self.assertNotIn("edit.html", home)
        self.assertNotIn("@PHOTO@", home)

    def test_invalid_rows(self):
        row = {"id": "example", "fields": ["AI"]}
        for invalid in [[row, row], [dict(row, fields=[])]]:
            with self.assertRaises(ValueError):
                timeline_html(dict(self.data, timeline=invalid))

    def test_named_downloads(self):
        self.data["timeline"] = [{"id": "example", "fields": ["AI"]}]
        pages = dict(build(self.data))
        home = pages["index.html"]
        self.assertIn('data-en="Woojune_Park_CV.pdf" data-ko="박우준_이력서.pdf"', home)
        self.assertIn('download="Woojune_Park_CV.pdf"', pages["cv/index.html"])
        self.assertNotIn("@CV_", home)
        for html in pages.values():
            self.assertNotIn("files/cv.pdf", html)
            self.assertNotIn("files/cv-ko.pdf", html)
