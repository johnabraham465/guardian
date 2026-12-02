# How to update the Guardian website

The site rebuilds by itself a minute or two after you save a change on GitHub.

## Add a weekly blog post

1. On GitHub, open the `_posts` folder and click **Add file → Create new file**.
2. Name the file with the date and a short title, using dashes:
   `2026-12-09-holiday-season-theft-tips.md`
3. Paste this at the top and fill it in:

```
---
layout: post
title: "Your post title here"
description: "One or two sentences that appear on the blog list and in Google."
category: Security tips
image: /assets/img/blog/your-photo.jpg   # optional, delete this line if no photo
---

Write the first paragraph here.

<!--more-->

## A heading

More text. Use **bold**, *italics*, lists starting with "- ", and links like [this](/#contact).
```

4. Click **Commit changes**. The post appears on `/blog/` and the newest 3 show on the home page.

**Adding a photo:** open `assets/img/blog/` → **Add file → Upload files**, upload the image (a wide 16:9 JPG works best), then put its path in the `image:` line.

## Add an Instagram video to the "Watch" section

1. In Instagram, open the reel or post → **…** → **Copy link**.
2. On GitHub, open `_data/instagram.yml` and click the pencil (edit) icon.
3. Under `reels:` add a new line: `  - https://www.instagram.com/reel/XXXXXXX/`
   (two spaces, a dash, a space, then the link). Put the newest at the top.
4. Click **Commit changes**.

Up to 6 videos are shown. They're automatically sized to fit phones and computers.
