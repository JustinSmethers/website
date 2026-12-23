from pathlib import Path
import subprocess
import sys

from django.core.exceptions import ValidationError
from django.test import TestCase

from blog.models import BlogPost
from blog.tagging import normalize_and_validate_tags


class TaggingUtilsTests(TestCase):
    def test_normalize_and_validate_tags_filters_invalid_entries(self):
        normalised, invalid = normalize_and_validate_tags(
            [" Post ", "TALK", "notes", "unknown", 123, "post"]
        )

        self.assertEqual(normalised, ["post", "talk", "notes"])
        self.assertEqual(invalid, ["unknown", "123"])


class BlogPostModelTests(TestCase):
    def test_tags_are_normalised_on_save(self):
        post = BlogPost.objects.create(
            title="Tagged Post",
            description="A post with tags",
            content="Body",
            thumbnail="https://example.com/image.png",
            post_name="tagged-post",
            tags=[" POST ", "talk"],
        )

        self.assertEqual(post.tags, ["post", "talk"])

    def test_invalid_tags_raise_validation_error(self):
        post = BlogPost(
            title="Bad Tags",
            description="Invalid tags should fail",
            content="Body",
            thumbnail="https://example.com/image.png",
            post_name="bad-tags",
            tags=["invalid"],
        )

        with self.assertRaises(ValidationError):
            post.save()


class TagValidationScriptTests(TestCase):
    def test_validate_tags_script_passes_for_repository_content(self):
        project_root = Path(__file__).resolve().parents[1]
        script_path = project_root / "scripts" / "validate_tags.py"
        result = subprocess.run(
            [sys.executable, str(script_path)], capture_output=True, text=True
        )

        self.assertEqual(result.returncode, 0, msg=result.stderr)


class HomePageTests(TestCase):
    def test_homepage_shows_the_blog(self):
        post = BlogPost.objects.create(
            title="A published post",
            post_name="published-post",
            tags=["post"],
        )

        response = self.client.get("/")

        self.assertTemplateUsed(response, "blog/blog_layout.html")
        self.assertContains(response, "<title>Justin Smethers | Senior Analytics Engineer</title>")
        self.assertContains(response, post.title)
        self.assertContains(response, 'href="/blog/post/published-post/"')

    def test_old_blog_index_serves_the_homepage_without_redirecting(self):
        root = self.client.get("/")
        old_blog = self.client.get("/blog/")

        self.assertContains(old_blog, '<link rel="canonical" href="https://justinsmethers.com/">')
        self.assertEqual(old_blog.content, root.content)


class AboutPageTests(TestCase):
    def test_about_page_has_a_canonical_url_and_a_local_portrait(self):
        response = self.client.get("/about/")

        self.assertTemplateUsed(response, "blog/about.html")
        self.assertContains(response, '<link rel="canonical" href="https://justinsmethers.com/about/">')
        self.assertContains(response, 'src="/static/blog/images/justin-smethers-portrait.jpg"')


class ReadingListTests(TestCase):
    def test_only_show_archive_after_three_weeks(self):
        from datetime import datetime, timezone

        for day in (1, 8, 15, 22):
            BlogPost.objects.create(
                post_name=f"reading-{day}",
                title=f"Reading {day}",
                date_posted=datetime(2026, 12, day, tzinfo=timezone.utc),
                tags=["reading"],
            )
            response = self.client.get("/")
            if day < 22:
                self.assertNotContains(response, "<details")

        recent, archive = response.content.decode().split("<details")
        self.assertEqual(recent.count('/blog/post/reading-'), 3)
        self.assertIn('href="/blog/post/reading-22/"', recent)
        self.assertIn('href="/blog/post/reading-1/"', archive)
        self.assertIn("Show all 4 weeks", archive)

    def test_reading_is_separate_from_notes(self):
        BlogPost.objects.create(post_name="notes", title="Notes", tags=["notes"])
        BlogPost.objects.create(post_name="weekly", title="Weekly", tags=["reading"])
        response = self.client.get("/")
        self.assertContains(response, 'href="/blog/post/weekly/"', count=1)
        self.assertContains(response, 'data-filter-tag="notes"')
        self.assertNotContains(response, 'data-filter-tag="reading"')
        self.assertEqual([post.post_name for post in response.context["posts"]], ["notes"])


class RecordedTalkTests(TestCase):
    def test_only_unique_recordings_from_talks_are_in_the_strip(self):
        for name, tag, link in [
            ("post", "post", "https://youtu.be/otherVideo1"),
            ("bad", "talk", "https://example.com/watch?v=abcdefGh_12"),
            ("none", "talk", "https://youtu.be/too-short"),
            ("short", "talk", "https://youtu.be/abcdefGh_12?t=1"),
            ("full", "talk", "https://www.youtube.com/watch?v=abcdefGh_12"),
        ]:
            BlogPost.objects.create(
                post_name=name, title=name, tags=[tag],
                content=f'<a href="{link}">Watch</a>',
            )
        response = self.client.get("/")
        self.assertContains(response, 'data-video="abcdefGh_12"', count=1)
        self.assertContains(response, 'class="film"', count=1)
        self.assertContains(response, 'class="post-list-item"', count=5)


class PostStyleTests(TestCase):
    def test_home_and_post_share_the_style_switch(self):
        BlogPost.objects.create(title="Test", post_name="test", content="<p>Hello</p>")
        for path in ["/", "/blog/post/test/"]:
            with self.subTest(path=path):
                response = self.client.get(path)
                self.assertTemplateUsed(response, "blog/site.html")
                self.assertContains(response, 'data-theme="factory"', count=1)
                self.assertContains(response, 'data-theme="simple"', count=1)

    def test_repeated_markdown_title_keeps_its_anchor(self):
        BlogPost.objects.create(
            title="Fluent Python notes part 1 (chapters 1-6)",
            post_name="notes",
            content='<h1 id="notes">Fluent Python Notes Part 1</h1><p>Text</p>',
        )
        response = self.client.get("/blog/post/notes/")
        self.assertContains(response, "<h1", count=1)
        self.assertContains(response, 'id="notes"')
        self.assertContains(response, "<p>Text</p>")

    def test_distinct_markdown_heading_is_preserved(self):
        BlogPost.objects.create(
            title="Test", post_name="test", content="<h1>Background</h1>",
        )
        self.assertContains(self.client.get("/blog/post/test/"), "<h1>Background</h1>")
