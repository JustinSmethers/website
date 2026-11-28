"""Render the existing Django blog as a static site without production access."""

import os
from pathlib import Path
import shutil
import sys
import tempfile
from xml.etree.ElementTree import Element, ElementTree, SubElement

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))
SITE_ORIGIN = "https://justinsmethers.com"


def main() -> None:
    # Always use the isolated settings, even if the shell targets production.
    os.environ["DJANGO_SETTINGS_MODULE"] = "buzzz.build_settings"
    import django

    django.setup()

    from django.core.management import call_command
    from django.templatetags.static import static
    from django.test import Client, override_settings
    from django.urls import reverse

    from blog.models import BlogPost

    call_command("migrate", verbosity=0, interactive=False)
    call_command("load_local_posts")
    posts = list(BlogPost.objects.order_by("post_name"))
    expected_posts = list((PROJECT_ROOT / "blog_posts").rglob("*.md"))
    if not posts or len(posts) != len(expected_posts):
        raise RuntimeError("Every Markdown post must produce one published page.")

    output = PROJECT_ROOT / "dist"
    with tempfile.TemporaryDirectory(prefix="static-build-", dir=PROJECT_ROOT) as temporary:
        staged = Path(temporary)
        with override_settings(STATIC_ROOT=staged / "static"):
            call_command("collectstatic", verbosity=0, interactive=False, ignore=["*.md", "admin"])

        client = Client()
        profile_images = {
            reverse("home"): "blog/images/justin-smethers-headshot.jpg",
            reverse("about"): "blog/images/justin-smethers-portrait.jpg",
        }
        canonical_paths = list(profile_images)
        canonical_paths.extend(reverse("blog:blog_detail", args=[post.post_name]) for post in posts)
        # Some browsers cached the previous root-to-blog 301. Keeping the old
        # index available prevents those redirects from looping.
        for path in [*canonical_paths, reverse("blog:index")]:
            response = client.get(path)
            if response.status_code != 200:
                raise RuntimeError(f"Unable to render {path}: HTTP {response.status_code}")
            page = staged / path.lstrip("/") / "index.html"
            page.parent.mkdir(parents=True, exist_ok=True)
            page.write_bytes(response.content)

        sitemap = Element(
            "urlset",
            xmlns="http://www.sitemaps.org/schemas/sitemap/0.9",
            attrib={"xmlns:image": "http://www.google.com/schemas/sitemap-image/1.1"},
        )
        for path in canonical_paths:
            entry = SubElement(sitemap, "url")
            SubElement(entry, "loc").text = f"{SITE_ORIGIN}{path}"
            if path in profile_images:
                image = SubElement(entry, "image:image")
                SubElement(image, "image:loc").text = f"{SITE_ORIGIN}{static(profile_images[path])}"
        ElementTree(sitemap).write(staged / "sitemap.xml", encoding="utf-8", xml_declaration=True)
        (staged / "robots.txt").write_text(
            f"User-agent: *\nSitemap: {SITE_ORIGIN}/sitemap.xml\n",
            encoding="utf-8",
        )

        redirects = []
        # The original GitHub importer used strip('.md'), which also removed
        # leading/trailing m and d characters from three published URLs.
        # Keep externally shared links working after using proper file stems.
        for source in sorted(expected_posts):
            legacy_name = source.name.strip(".md")
            if legacy_name != source.stem:
                canonical = reverse("blog:blog_detail", args=[source.stem])
                legacy = reverse("blog:blog_detail", args=[legacy_name])
                redirects.append(f"{legacy} {canonical} 301")
        (staged / "_redirects").write_text("\n".join(redirects) + "\n", encoding="utf-8")
        # Preview deployments should not appear in search results. The preview
        # hostname is separate from the canonical production domain.
        (staged / "_headers").write_text(
            "https://:worker.justin-smethers.workers.dev/*\n"
            "  X-Robots-Tag: noindex\n"
            "/*\n"
            "  X-Content-Type-Options: nosniff\n",
            encoding="utf-8",
        )
        # Keep the database, credentials and Markdown sources out of the export.
        if output.exists():
            shutil.rmtree(output)
        shutil.copytree(staged, output)

    print(f"Built {len(posts)} posts, the blog homepage, and the sitemap in {output}")


if __name__ == "__main__":
    main()
