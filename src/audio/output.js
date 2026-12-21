export const outputKey = "rosu.output";
export const legacyKey = "rosu.legacyAudio";
export const legacyAudio = localStorage.getItem(legacyKey) === "true";
const outputs = new Set();
let selected = localStorage.getItem(outputKey) || "";

export function registerOutput(output) {
  if (!output.setSinkId) return;
  outputs.add(output);
  if (selected) output.setSinkId(selected).catch(() => {
    // A disconnected device must not leave music and effects on different sinks.
    selectOutput("").catch(() => {});
  });
}

async function selectOutput(id) {
  await Promise.all([...outputs].map((output) => output.setSinkId(id)));
  selected = id;
  if (id) localStorage.setItem(outputKey, id);
  else localStorage.removeItem(outputKey);
}

export async function setupOutput(select, status) {
  const devices = navigator.mediaDevices;
  if (!devices?.enumerateDevices || !window.AudioContext?.prototype.setSinkId ||
      !HTMLMediaElement.prototype.setSinkId) return;
  try {
    for (const device of await devices.enumerateDevices()) {
      if (device.kind !== "audiooutput" || !device.deviceId || device.deviceId === "default") continue;
      select.add(new Option(device.label || "Output " + select.length, device.deviceId));
    }
    if (devices.selectAudioOutput) select.add(new Option("Choose another device…", "choose"));
    select.value = selected;
    if (select.selectedIndex < 0) select.selectedIndex = 0;
    select.disabled = select.length < 2;
  } catch {
    return;
  }
  select.onchange = async () => {
    select.disabled = true;
    status.textContent = "";
    try {
      if (select.value === "choose") {
        const device = await devices.selectAudioOutput();
        if (![...select.options].some((o) => o.value === device.deviceId))
          select.add(new Option(device.label || "Selected output", device.deviceId));
        select.value = device.deviceId;
      }
      await selectOutput(select.value);
    } catch {
      await selectOutput(selected).catch(() => selectOutput("")).catch(() => {});
      status.textContent = "Could not switch audio output.";
    } finally {
      select.value = selected;
      select.disabled = false;
    }
  };
}
