import unittest
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
import server


class LinkStudioTests(unittest.TestCase):
    def test_detects_major_platforms(self) -> None:
        self.assertEqual(server.detect_platform("https://www.facebook.com/watch/?v=123"), "Facebook")
        self.assertEqual(server.detect_platform("https://www.reddit.com/r/videos/comments/abc"), "Reddit")
        self.assertEqual(server.detect_platform("https://www.tiktok.com/@user/video/999"), "TikTok")
        self.assertEqual(server.detect_platform("https://youtu.be/dQw4w9WgXcQ"), "YouTube")
        self.assertEqual(server.detect_platform("https://vimeo.com/123456", "Vimeo"), "Vimeo")

    def test_validates_urls_and_blocks_private_hosts(self) -> None:
        self.assertEqual(
            server.validate_media_url("https://www.reddit.com/r/test/comments/123/"),
            "https://www.reddit.com/r/test/comments/123/",
        )
        with self.assertRaises(ValueError):
            server.validate_media_url("")
        with self.assertRaises(ValueError):
            server.validate_media_url("file:///etc/passwd")
        with self.assertRaises(ValueError):
            server.validate_media_url("http://127.0.0.1:8080/secret")
        with self.assertRaises(ValueError):
            server.validate_media_url("http://192.168.1.10/cam.mp4")

    def test_builds_resolution_tiers_up_to_4k(self) -> None:
        formats = [
            {"height": 480, "vcodec": "avc1", "filesize": 12_000_000},
            {"height": 720, "vcodec": "avc1", "filesize": 24_000_000},
            {"height": 1080, "vcodec": "avc1", "filesize": 48_000_000},
            {"height": 1440, "vcodec": "vp9", "filesize": 95_000_000},
        ]
        max_h, tiers = server.build_quality_tiers(formats)
        self.assertEqual(max_h, 1440)
        by_id = {t["id"]: t for t in tiers}
        self.assertTrue(by_id["480"]["available"])
        self.assertTrue(by_id["720"]["available"])
        self.assertTrue(by_id["1080"]["available"])
        self.assertTrue(by_id["1440"]["available"])
        self.assertFalse(by_id["2160"]["available"])
        self.assertTrue(by_id["audio"]["available"])

    def test_cors_allows_localhost_only(self) -> None:
        self.assertTrue(server.is_allowed_origin("http://localhost:4173"))
        self.assertTrue(server.is_allowed_origin("http://127.0.0.1:4820"))
        self.assertTrue(server.is_allowed_origin("https://spurframe.example.com"))
        self.assertFalse(server.is_allowed_origin("http://evil.example.com"))
        self.assertFalse(server.is_allowed_origin(""))


if __name__ == "__main__":
    unittest.main()
