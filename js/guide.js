// The public setup guide. `el` is the element builder from app.js.
export function guidePage(el) {
  const out = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
  const b = (text) => el('strong', {}, text);
  const code = (text) => el('code', {}, text);
  const steps = (...items) => el('ol', {}, ...items.map((i) => el('li', {}, ...[i].flat())));
  const section = (title, ...body) => el('section', {}, el('h2', {}, title), ...body);

  return el('div', { className: 'settings guide' },
    el('h1', {}, 'Set up your own star.D'),
    el('p', {}, 'star.D shows only the YouTube channels and playlists you star. You need a Google account. Everything you enter stays in your own browser, so your list is separate from everyone else\'s.'),

    section('1. Create a free YouTube API key',
      el('p', {}, 'The key lets star.D ask YouTube for the videos on your list. It needs no payment card; skip any offer of a free trial.'),
      steps(
        [out('https://console.cloud.google.com/projectcreate', 'Create a Google Cloud project'), '. Any name works, such as ', b('star.D'), '.'],
        ['Open ', out('https://console.cloud.google.com/apis/library/youtube.googleapis.com', 'YouTube Data API v3'), ', check that your new project is selected at the top, and choose ', b('Enable'), '.'],
        ['Open ', out('https://console.cloud.google.com/apis/credentials', 'Credentials'), ', then choose ', b('Create credentials'), ' and ', b('API key'), '.'],
        ['Under API restrictions, select only ', b('YouTube Data API v3'), '.'],
        ['Under Application restrictions, choose ', b('Websites'), ' and add ', code(`${location.origin}/*`), '. This stops the key working on other sites.'],
        ['Create the key and copy it. Google can take about five minutes to apply the restrictions.'],
      )),

    section('2. Save the key in star.D',
      steps(
        [el('a', { href: '#/settings' }, 'Open Settings'), ' and paste the key under ', b('YouTube API key'), '.'],
        ['Choose ', b('Save'), '. Keep the key private, and never post it or show it in a screenshot.'],
      )),

    section('3. Star channels and playlists',
      steps(
        ['Open the channel on YouTube and copy its ', b('@handle'), ', shown under the channel name, or copy the page address.'],
        ['In Settings, paste it under ', b('Starred channels and playlists'), ' and choose ', b('Star'), '.'],
        ['For a playlist, paste its link instead. It must be public or unlisted.'],
      ),
      el('p', {}, 'Links to single videos do not work. To allow only certain videos, put them in a YouTube playlist of your own and star that.')),

    section('4. If it is for a child',
      steps(
        ['Set a ', b('Parent PIN'), ' in Settings. It locks Settings and History.'],
        ['To set up a tablet, choose ', b('Copy setup link'), ' in Settings and open the link on the tablet.'],
        ['In Chrome on the tablet, choose ', b('Add to Home screen'), ', then ', b('Install'), '.'],
        ['Turn on app pinning in the tablet\'s settings, so the child stays in the app.'],
      )),

    section('How much is free?',
      el('p', {}, 'Google gives each project 10,000 units a day. Opening star.D with 10 starred channels uses about 15, and watching videos from your list uses none. If you run out, new videos stop loading until midnight Pacific time. You are not charged.')),

    section('Privacy',
      el('p', {}, 'star.D has no accounts, server or tracking of its own. Your key, list, PIN and 30-day viewing history are stored in this browser. Clearing its data deletes them.'),
      el('p', {}, 'Videos and video details come from YouTube, using the YouTube API Services and player, so Google receives those requests. See the ',
        out('https://www.youtube.com/t/terms', 'YouTube Terms of Service'), ' and ',
        out('https://policies.google.com/privacy', 'Google Privacy Policy'), '. star.D is not made or endorsed by YouTube.')));
}
