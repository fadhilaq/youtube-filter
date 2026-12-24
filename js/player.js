const TICK_MS = 5000;
let apiReady;

function loadApi() {
  apiReady ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      apiReady = undefined;
      reject(new Error('The YouTube player could not be loaded.'));
    };
    document.head.append(script);
  });
  return apiReady;
}

// Plays a video in `box`. The player is removed when the video ends, so
// YouTube's end-screen suggestions never stay up. onWatch receives the seconds
// spent playing, every few seconds. Returns a stop function.
export function play(box, videoId, { onEnd, onError, onWatch }) {
  let player;
  let stopped = false;
  let playingSince = null;
  const count = () => {
    if (playingSince === null) return;
    const now = performance.now();
    // Cap the gap, so a tablet that slept mid-video does not add hours.
    onWatch(Math.min(now - playingSince, 60_000) / 1000);
    playingSince = now;
  };
  const timer = setInterval(count, TICK_MS);
  const stop = () => {
    count();
    playingSince = null;
    clearInterval(timer);
    stopped = true;
    player?.destroy();
    player = undefined;
  };
  loadApi().then((YT) => {
    if (stopped) return;
    const mount = document.createElement('div');
    box.replaceChildren(mount);
    player = new YT.Player(mount, {
      host: 'https://www.youtube-nocookie.com',
      videoId,
      playerVars: { rel: 0, playsinline: 1, iv_load_policy: 3, origin: location.origin },
      events: {
        onStateChange: (e) => {
          if (stopped) return;
          count();
          playingSince = e.data === YT.PlayerState.PLAYING ? performance.now() : null;
          if (e.data === YT.PlayerState.ENDED) {
            stop();
            onEnd();
          }
        },
        onError: (e) => {
          stop();
          onError(`YouTube could not play this video (error ${e.data}).`);
        },
      },
    });
  }).catch((err) => {
    if (stopped) return;
    stop();
    onError(err.message);
  });
  return stop;
}
