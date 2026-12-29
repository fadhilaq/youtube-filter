# star.D

<img src="icons/logo.svg" alt="star.D logo" width="320">

A small web app that shows only the YouTube channels and playlists you star.
The name is short for "starred".
It has no YouTube recommendations, comments or autoplay, and it hides Shorts-length videos.
The home page has a row of channel pictures, categories you define by keyword, and sorting by date, views or shuffle.
While a video plays, it suggests up to four others, only from your starred list.

## Use it yourself

Open https://fadhilaq.github.io/youtube-filter/ and follow the
[setup guide](https://fadhilaq.github.io/youtube-filter/#/guide). In short:

1. Create a free YouTube Data API v3 key in the [Google Cloud console](https://console.cloud.google.com/).
   No payment card is needed.
2. Restrict it to **YouTube Data API v3** and to the website `https://fadhilaq.github.io/*`
   (or your own address, if you host a copy).
3. In the app's Settings, save the key.
4. Star channels by pasting an @handle or channel link, or a playlist link.

Your key, list and history stay in your own browser. Do not commit or share the key.
Refreshing costs roughly 1 to 2 quota units per starred channel; the free default is 10,000 a day.

## History and watch time

History shows what was played on this device and for how long, per day, for the last 30 days.
It is locked by the parent PIN. Time counts only while a video is playing, and is not copied by setup links.

## Ular Tangga Ceria

[`ular-tangga/`](ular-tangga/) is a separate game in this repository: snakes and ladders in Indonesian for a 3 to 4 year old.
Landing on a ladder or snake starts a spoken challenge. Failing on a ladder sends the piece back down; succeeding on a snake sends it back up.
Parents switch each of the ten challenge types on or off, set its difficulty, and can add family names and photos, which stay in the browser.
Once deployed it is at https://fadhilaq.github.io/youtube-filter/ular-tangga/.
Pictures are from Microsoft's Fluent Emoji (MIT licence).

## Run it

```bash
npm start
```

Open http://localhost:8000, go to Settings, save the key and star a channel.
The app is plain static files with no build step, so any static host works.
Opening `index.html` directly from disk does not.

## Put it online with GitHub Pages

1. Merge the app into the `main` branch.
2. On a free GitHub plan the repository must be public: **Settings > General > Danger Zone > Change visibility**.
3. In **Settings > Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`, and save.
4. After a minute or two the app is at https://fadhilaq.github.io/youtube-filter/.
5. In the Google Cloud console, restrict the API key to the website `https://fadhilaq.github.io/*`.
   Use the address without `/youtube-filter`, because browsers send Google only the first part.
   Add `http://localhost:8000/*` too if you also run it on your computer.

The page is public, but it contains no key or starred list. Enter those on each device.

## Install it on an Android tablet

1. Open the app's web address in Chrome on the tablet.
2. Tap the three dots, then **Add to Home screen**, then **Install**.
3. Open it from the new icon. It runs full screen, without an address bar.
4. On the device where the app is already set up, open Settings and choose **Copy setup link**.
   Send the link to yourself, open it in Chrome on the tablet and choose **Set up this device**.

Devices do not stay in sync: after changing the list, copy a new link and open it again.
The link contains your API key, so do not share it, and delete the message afterwards.

## Set it up for a child

1. Star the channels and playlists, then set a parent PIN in Settings.
2. Block youtube.com as a site using the device's parental controls. Allow the app's own address,
   and check that videos still play: the embedded player loads from `www.youtube-nocookie.com`
   and its script from `www.youtube.com/iframe_api`, so some blockers will stop it too.
3. Watch a few videos in the app yourself first. Starring a channel approves everything it uploads
   later; a playlist is narrower, but its owner can still add to it.

If you forget the PIN, clear the browser's data for the app. That also removes the key and the starred list.

## Test

```bash
npm test
```

## Limits

- Categories and sorting cover only the videos loaded so far. "Load older videos" brings in more.
- Videos cannot be downloaded for offline use: YouTube's terms do not allow it.
- The API does not label Shorts, so the filter hides every video of 3 minutes or less. You can turn it off.
- Search covers only videos already loaded from your starred list.
- Settings are saved per browser. A setup link copies them to another device, but does not keep them in sync.
- The video is YouTube's own embedded player. It can show ads, suggestions while paused, and links to youtube.com.
- This filters the app, not the device: it does not block youtube.com.
- The parent PIN deters casual changes. Someone who can use developer tools or clear the browser's data can get past it.
