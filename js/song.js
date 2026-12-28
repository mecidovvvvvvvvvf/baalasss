/**
 * Music Box Audio Controller — uses a single Audio instance for assets/music/song.mp3.
 * Toggle playback on E press: play -> stop -> replay from start.
 * Never creates multiple audio instances and ignores background music mute toggle.
 */
let player = null;
let currentAudio = null;

function ensurePlayer(audio) {
  if (audio) currentAudio = audio;
  if (!player) {
    player = new Audio("./assets/music/song.mp3");
    player.preload = "auto";
    player.loop = false;

    const notify = (on) => {
      if (currentAudio && typeof currentAudio.setMusicBoxPlaying === "function") {
        currentAudio.setMusicBoxPlaying(on);
      } else if (currentAudio?.musicGain && currentAudio?.ctx) {
        const target = on ? 0 : (currentAudio.bgMusicEnabled === false ? 0 : currentAudio.musicVolume * 0.45);
        currentAudio.musicGain.gain.setTargetAtTime(target, currentAudio.ctx.currentTime, 0.35);
      }
    };

    player.addEventListener("play", () => notify(true));
    player.addEventListener("pause", () => notify(false));
    player.addEventListener("ended", () => {
      player.currentTime = 0;
      notify(false);
    });
    player.addEventListener("error", (err) => {
      console.warn("Musiqi qutusu faylı yüklənmədi (assets/music/song.mp3):", err);
      notify(false);
    });

    if (currentAudio) {
      currentAudio.song = player;
    }
  }
  return player;
}

export function isSongPlaying() {
  return Boolean(player && !player.paused && !player.ended);
}

export function stopSong(audio) {
  if (audio) currentAudio = audio;
  if (!player) return;
  try {
    if (!player.paused) player.pause();
    player.currentTime = 0;
  } catch (_) {}
  if (currentAudio && typeof currentAudio.setMusicBoxPlaying === "function") {
    currentAudio.setMusicBoxPlaying(false);
  }
}

export function toggleSong(audio) {
  const p = ensurePlayer(audio);
  if (!p.paused && !p.ended) {
    stopSong(audio);
    return false;
  }
  // Independent volume so main menu background music toggle never silences the music box
  p.volume = 1.0;
  try {
    p.currentTime = 0;
  } catch (_) {}
  const playPromise = p.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch((e) => {
      console.warn("Mahnı çalınmadı (autoplay məhdudiyyəti):", e);
      if (currentAudio && typeof currentAudio.setMusicBoxPlaying === "function") {
        currentAudio.setMusicBoxPlaying(false);
      }
    });
  }
  return true;
}

// Keep backward-compatible export name
export function playSong(audio) {
  return toggleSong(audio);
}
