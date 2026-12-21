import json
import re
import unittest

from build import ROOT, build


class PublicMarkdown(unittest.TestCase):
    def test_project_documents_follow_the_public_pages(self):
        data = json.loads((ROOT / "data/cv.json").read_text(encoding="utf-8"))
        data["private_test_field"] = "never-export-this"
        pages = dict(build(data))
        full = pages["llms-full.txt"]
        self.assertNotIn("never-export-this", full)
        self.assertIn("/llms-full.txt", pages["llms.txt"])
        self.assertEqual(len(re.findall(r"^# ", full, re.M)), 1)
        for item in data["projects"]:
            if not (pg := item.get("page")):
                continue
            path = f'portfolio/{pg["slug"]}/index.md'
            self.assertIn("/" + path, pages["llms.txt"])
            doc = pages[path]
            self.assertIn(f'## {pg["title"]}', full)
            self.assertNotIn("<script", doc)
            for section in pg["sections"]:
                self.assertIn(f'## {section["title"]}', doc)
                for step in section.get("steps", []):
                    self.assertIn(" ".join(step["text"].split()), doc)
            if pg.get("hero"):
                self.assertIn(pg["hero"]["note"], doc)
