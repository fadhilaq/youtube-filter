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
// YouTube's end-screen suggestions never stay up. Returns a stop function.
export function play(box, videoId, { onEnd, onError }) {
  let player;
  let stopped = false;
  const stop = () => {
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
    if (!stopped) onError(err.message);
  });
  return stop;
}
