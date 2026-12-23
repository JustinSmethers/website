import re
from html import unescape

from django.contrib.staticfiles import finders
from django.templatetags.static import static
from django.shortcuts import render, get_object_or_404
from .models import BlogPost


YOUTUBE_LINK = re.compile(
    r"""href=["']https://(?:www\.youtube\.com/watch\?v=|youtu\.be/)"""
    r"""([A-Za-z0-9_-]{11})(?=["'&?#])"""
)


def recorded_talks(posts):
    """Use the first recording linked by each talk, newest first."""
    seen = set()
    for post in posts:
        if "talk" not in post.tags:
            continue
        match = YOUTUBE_LINK.search(post.content)
        if match and match[1] not in seen:
            seen.add(match[1])
            still = f"blog/terminal/stills/{match[1]}.jpg"
            poster = static(still) if finders.find(still) else post.thumbnail
            yield {
                "post": post,
                "video_id": match[1],
                "poster": poster or f"https://i.ytimg.com/vi/{match[1]}/hqdefault.jpg",
            }


def blog_home(request):
    posts = []
    reading = []
    for post in BlogPost.objects.order_by('-date_posted', 'post_name'):
        if 'reading' in post.tags:
            reading.append(post)
        else:
            posts.append(post)

    all_tags = sorted({tag for post in posts for tag in post.tags})
    return render(
        request,
        'blog/blog_layout.html',
        {
            'posts': posts,
            'reading': reading,
            'talks': list(recorded_talks(posts)),
            'all_tags': all_tags,
        },
    )


def blog_detail(request, post_name):
    post = get_object_or_404(BlogPost, post_name=post_name)
    content = post.content
    # Older posts repeat the title in Markdown, sometimes without a chapter range.
    heading = re.match(r'\s*<h1(?: id="([^"]+)")?>([^<]+)</h1>', content)
    title_id = "post-title"
    if heading:
        title = re.sub(r" \(chapters? [0-9-]+\)$", "", post.title, flags=re.I)
        if unescape(heading[2]).casefold().removeprefix("the ") == title.casefold().removeprefix("the "):
            title_id = heading[1] or title_id
            content = content[heading.end():]
    return render(request, "blog/blog_detail.html", {
        "post": post,
        "content": content,
        "title_id": title_id,
    })
