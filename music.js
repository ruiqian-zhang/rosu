import playlist from "./playlist.json";
import { level } from "./mixer.js";

const tracks = playlist.filter((song) => song.id);
const $ = (selector) => document.querySelector(selector);
const volume = $("#volume");
const mute = $("#mute");
let index = 0;
let player;
let ready = false;
let active = false;
let requested = false;
let failures = 0;
let retry;
volume.value = localStorage.getItem("musicVolume") ?? 35;
let lastVolume = Number(volume.value) || 35;

function adjust() {
  const value = Number(volume.value);
  if (value) lastVolume = value;
  localStorage.setItem("musicVolume", value);
  $("#level").textContent = value + "%";
  mute.setAttribute("aria-label", value ? "Mute" : "Unmute");
  mute.setAttribute("aria-pressed", String(!value));
  if (!ready) return;
  // The embedded player only accepts whole percentages.
  const gain = level(1);
  player.setVolume(gain ? Math.max(1, Math.round(gain * 100)) : 0);
  if (value) player.unMute();
  else player.mute();
}
volume.oninput = adjust;
mute.onclick = () => {
  volume.value = Number(volume.value) ? 0 : lastVolume;
  volume.dispatchEvent(new Event("input"));
};
adjust();

function display() {
  const song = tracks[index];
  $("#watch").href = "https://www.youtube.com/watch?v=" + song.id;
  $("#queue").value = String(index);
  $("#status").textContent = "";
}
tracks.forEach((song, i) =>
  $("#queue").add(
    new Option(i + 1 + ". " + song.title + " · " + song.artist, i),
  ),
);
display();

function select(i, manual = true) {
  if (!active && manual)
    document.querySelector("header [data-page=player]").click();
  clearTimeout(retry);
  if (manual) failures = 0;
  index = (i + tracks.length) % tracks.length;
  requested = true;
  display();
  if (ready) player.loadVideoById(tracks[index].id);
}
$("#queue").onchange = (e) => select(Number(e.target.value));
$("#previous").onclick = () => select(index - 1);
$("#next").onclick = () => select(index + 1);

function error() {
  $("#status").textContent = "Unavailable here · Try Next or open YouTube";
  if (active && ++failures < 4) {
    clearTimeout(retry);
    retry = setTimeout(() => select(index + 1, false), 1100);
  }
}

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("video", {
    width: "100%",
    height: "100%",
    videoId: tracks[index].id,
    playerVars: { playsinline: 1, origin: location.origin, rel: 0 },
    events: {
      onReady() {
        ready = true;
        adjust();
        if (active && requested) player.loadVideoById(tracks[index].id);
      },
      onStateChange({ data }) {
        if (data === YT.PlayerState.PLAYING) {
          if (!active) {
            player.pauseVideo();
            return;
          }
          clearTimeout(retry);
          failures = 0;
          requested = true;
          $("#status").textContent = "";
        } else if (data === YT.PlayerState.ENDED && active)
          select(index + 1, false);
        else if (data === YT.PlayerState.PAUSED && active) requested = false;
      },
      onAutoplayBlocked() {
        $("#status").textContent = "Press Play in the video to start";
      },
      onError: error,
    },
  });
};
const script = document.createElement("script");
script.src = "https://www.youtube.com/iframe_api";
script.onerror = () => {
  $("#status").textContent = "Player unavailable · Open YouTube";
};
document.head.append(script);

export function showMusic(visible, start = false) {
  active = visible && $("footer").getClientRects().length > 0;
  clearTimeout(retry);
  if (start) requested = true;
  if (!ready) return;
  if (!active) player.pauseVideo();
  else if (requested) player.loadVideoById(tracks[index].id);
}

window.addEventListener("resize", () => {
  if (active && !$("footer").getClientRects().length) showMusic(false);
});
