const joinCard = document.querySelector("#joinCard");
const roomCard = document.querySelector("#roomCard");
const nameInput = document.querySelector("#nameInput");
const roomInput = document.querySelector("#roomInput");
const joinButton = document.querySelector("#joinButton");
const randomRoom = document.querySelector("#randomRoom");
const roomTitle = document.querySelector("#roomTitle");
const participants = document.querySelector("#participants");
const muteButton = document.querySelector("#muteButton");
const muteLabel = document.querySelector("#muteLabel");
const speakerButton = document.querySelector("#speakerButton");
const leaveButton = document.querySelector("#leaveButton");
const copyInvite = document.querySelector("#copyInvite");
const connectionText = document.querySelector("#connectionText");
const connectionStatus = document.querySelector(".connection-status");
const toast = document.querySelector("#toast");
const audioContainer = document.querySelector("#audioContainer");

let peer;
let localStream;
let roomId = "";
let displayName = "";
let muted = false;
const connections = new Map();
const peerNames = new Map();

nameInput.value = localStorage.getItem("voxa-name") || "";
const urlRoom = new URLSearchParams(location.search).get("room");
if (urlRoom) roomInput.value = urlRoom.slice(0, 24);

randomRoom.addEventListener("click", () => {
  const words = ["amber", "silver", "cosmic", "neon", "mango", "crystal"];
  roomInput.value = `${words[Math.floor(Math.random() * words.length)]}-${Math.floor(100 + Math.random() * 900)}`;
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function safeRoom(value) {
  return value.trim().toLower().replace(/[^a-z0-9-]/gi, "-").replace(/^-+|-+$/g, "").slice(0, 24);
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

function addParticipant(id, name, isLocal = false) {
  peerNames.set(id, name);
  if (document.querySelector(`[data-peer="${CSS.escape(id)}"]`)) return;
  const element = document.createElement("div");
  element.className = "participant";
  element.dataset.peer = id;
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  element.innerHTML = `<div class="avatar">${initial}</div><div class="participant-name">${escapeHtml(name)}</div>`;
  if (isLocal) element.style.order = "-1";
  participants.appendChild(element);
}

function removeParticipant(id) {
  peerNames.delete(id);
  document.querySelector(`[data-peer="${CSS.escape(id)}"]`)?.remove();
  document.querySelector(`[data-audio="${CSS.escape(id)}"]`)?.remove();
  connections.get(id)?.close();
  connections.delete(id);
}

function setupConnection(connection) {
  connections.set(connection.peer, connection);

  connection.on("stream", (remoteStream) => {
    let audio = document.querySelector(`[data-audio="${CSS.escape(connection.peer)}"]`);
    if (!audio) {
      audio = document.createElement("audio");
      audio.dataset.audio = connection.peer;
      audio.autoplay = true;
      audioContainer.appendChild(audio);
    }
    audio.srcObject = remoteStream;
  });

  connection.on("data", (data) => {
    if (data?.type === "name") addParticipant(connection.peer, data.name);
  });

  connection.on("close", () => removeParticipant(connection.peer));
  connection.on("error", () => removeParticipant(connection.peer));
  connection.send({ type: "name", name: displayName });
}

async function joinRoom() {
  displayName = nameInput.value.trim() || "Guest";
  roomId = safeRoom(roomInput.value);
  if (!roomId) {
    showToast("রুম কোড দিন");
    roomInput.focus();
    return;
  }

  joinButton.disabled = true;
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false
    });
  } catch {
    joinButton.disabled = false;
    showToast("মাইক্রোফোনের অনুমতি দিন");
    return;
  }

  localStorage.setItem("voxa-name", displayName);
  roomTitle.textContent = roomId;
  joinCard.classList.add("hidden");
  roomCard.classList.remove("hidden");
  addParticipant("local", displayName, true);
  connectionStatus.classList.add("online");
  connectionText.textContent = "Connected";
  history.replaceState({}, "", `?room=${encodeURIComponent(roomId)}`);

  const hostId = `voxa-host-${roomId}`;
  startPeer(hostId);
}

function startPeer(hostId) {
  peer = new Peer(hostId, {
    config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] }
  });

  peer.on("open", () => {
    showToast("আপনি রুমের হোস্ট");
  });

  peer.on("call", (call) => {
    call.answer(localStream);
  });

  peer.on("connection", (connection) => {
    setupConnection(connection);
    connection.on("open", () => connection.send({ type: "name", name: displayName }));
  });

  peer.on("error", (error) => {
    if (error.type === "unavailable-id") {
      peer.destroy();
      joinAsGuest(hostId);
    } else if (error.type !== "peer-unavailable") {
      showToast("সংযোগে সমস্যা হচ্ছে");
    }
  });
}

function joinAsGuest(hostId) {
  peer = new Peer({
    config: { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] }
  });

  peer.on("open", (guestId) => {
    const connection = peer.connect(hostId, { reliable: true });
    connection.on("open", () => {
      setupConnection(connection);
      connection.send({ type: "name", name: displayName });
    });

    const call = peer.call(hostId, localStream);
    if (call) {
      call.on("stream", (remoteStream) => {
        let audio = document.querySelector(`[data-audio="${CSS.escape(hostId)}"]`);
        if (!audio) {
          audio = document.createElement("audio");
          audio.dataset.audio = hostId;
          audio.autoplay = true;
          audioContainer.appendChild(audio);
        }
        audio.srcObject = remoteStream;
      });
    }
  });

  peer.on("call", (call) => call.answer(localStream));
  peer.on("error", () => showToast("হোস্ট এখনও অনলাইনে নেই"));
}

joinButton.addEventListener("click", joinRoom);
roomInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") joinRoom();
});

muteButton.addEventListener("click", () => {
  muted = !muted;
  localStream.getAudioTracks().forEach((track) => { track.enabled = !muted; });
  muteButton.classList.toggle("active", muted);
  muteLabel.textContent = muted ? "Unmute" : "Mute";
  document.querySelector("#micIcon").textContent = muted ? "🔇" : "🎙";
});

speakerButton.addEventListener("click", () => {
  document.querySelectorAll("audio").forEach((audio) => { audio.muted = !audio.muted; });
  speakerButton.classList.toggle("active");
  showToast("Speaker toggle");
});

leaveButton.addEventListener("click", () => {
  peer?.destroy();
  localStream?.getTracks().forEach((track) => track.stop());
  participants.replaceChildren();
  audioContainer.replaceChildren();
  roomCard.classList.add("hidden");
  joinCard.classList.remove("hidden");
  joinButton.disabled = false;
  connectionStatus.classList.remove("online");
  connectionText.textContent = "Offline";
  history.replaceState({}, "", location.pathname);
});

copyInvite.addEventListener("click", async () => {
  const invite = `${location.origin}${location.pathname}?room=${encodeURIComponent(roomId)}`;
  try {
    await navigator.clipboard.writeText(invite);
  } catch {
    window.prompt("Invite link", invite);
  }
  showToast("Invite link copied");
});
