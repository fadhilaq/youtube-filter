// The public introduction. `el` is the element builder from app.js.
export function aboutPage(el) {
  const section = (title, ...body) => el('section', {}, el('h2', {}, title), ...body);
  const points = (...items) => el('ul', { className: 'points' },
    ...items.map(([name, text]) => el('li', {}, el('strong', {}, name), ` ${text}`)));

  return el('div', { className: 'settings guide' },
    el('h1', {}, 'About star.D'),
    el('p', {}, 'star.D is a calmer way to watch YouTube. You star the channels and playlists you trust, and only their videos appear. The name is short for "starred". It suits young children, and works just as well for your own focus.'),
    section('What you can do', points(
      ['Star channels and playlists.', 'Nothing else is shown, and links to other videos are refused.'],
      ['Browse by channel.', 'Tap a picture in the top row to see only that channel.'],
      ['Browse by category.', 'Videos are grouped by words you choose, such as Minecraft or LEGO.'],
      ['Sort.', 'Show the newest first, the most viewed first, or shuffle.'],
      ['Skip distractions.', 'No comments or autoplay, and videos of 3 minutes or less are hidden unless you allow them.'],
      ['Check watch time.', 'History shows what was played on this device over the last 30 days.'],
      ['Lock it.', 'A parent PIN protects Settings and History.'],
    )),
    section('What it cannot do', points(
      ['Remove ads.', 'Videos play in YouTube\'s own player, which can show ads and links to YouTube.'],
      ['Play offline.', 'YouTube does not allow apps like this one to download its videos.'],
      ['Block YouTube.', 'Use the device\'s parental controls for that. The PIN deters casual changes only.'],
    )),
    section('Start using it',
      el('p', {}, 'It is free. You need your own YouTube API key, and the guide shows how to get one.'),
      el('a', { className: 'button', href: '#/guide' }, 'How to set up')),
    section('Good to know',
      el('p', {}, 'Your key, list and history stay in your browser. star.D is an independent project, not made or endorsed by YouTube or by any channel or brand shown in it.')));
}
