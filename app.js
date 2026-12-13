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

const peerId = crypto.randomUUID();
let socket;
let localStream;
let roomId = "";
let displayName = "";
let muted = false;
const peerConnections = new Map();
const peerNames = new Map();

const rtcConfig = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" }
  ]
};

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
  peerConnections.get(id)?.close();
  peerConnections.delete(id);
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

async function joinRoom() {
  displayName = nameInput.value.trim() || "Guest";
  roomId = roomInput.value.trim().toLower();
  roomId = roomId.replace(/[^a-z0-9-]/gi, "-").slice(0, 24);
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
  } catch (error) {
    joinButton.disabled = false;
    showToast("মাইক্রোফোনের অনুমতি দিন");
    return;
  }

  localStorage.setItem("voxa-name", displayName);
  roomTitle.textContent = roomId;
  joinCard.classList.add("hidden");
  roomCard.classList.remove("hidden");
  addParticipant(peerId, displayName, true);

  const protocol = location.protocol === "https:" ? "wss:" : "ws:";
  socket = new WebSocket(`${protocol}//${location.host}`);

  socket.addEventListener("open", () => {
    connectionStatus.classList.add("online");
    connectionText.textContent = "Connected";
    socket.send(JSON.stringify({ type: "join", roomId, peerId, name: displayName }));
  });

  socket.addEventListener("close", () => {
    connectionStatus.classList.remove("online");
    connectionText.textContent = "Offline";
  });

  socket.addEventListener("message", async (event) => {
    const message = JSON.parse(event.data);
    if (message.type === "joined") {
      for (const peer of message.peers) {
        addParticipant(peer.peerId, peer.name);
        await createOffer(peer.peerId);
      }
    }
    if (message.type === "peer-joined") addParticipant(message.peerId, message.name);
    if (message.type === "peer-left") removeParticipant(message.peerId);
    if (message.type === "offer") await receiveOffer(message);
    if (message.type === "answer") await receiveAnswer(message);
    if (message.type === "ice-candidate") await receiveIce(message);
  });

  history.replaceState({}, "", `?room=${encodeURIComponent(roomId)}`);
}

function createConnection(targetId) {
  if (peerConnections.has(targetId)) return peerConnections.get(targetId);
  const connection = new RTCPeerConnection(rtcConfig);
  peerConnections.set(targetId, connection);

  localStream.getTracks().forEach((track) => connection.addTrack(track, localStream));

  connection.onicecandidate = ({ candidate }) => {
    if (candidate) socket.send(JSON.stringify({
      type: "ice-candidate",
      target: targetId,
      candidate
    }));
  };

  connection.ontrack = ({ streams }) => {
    let audio = document.querySelector(`[data-audio="${CSS.escape(targetId)}"]`);
    if (!audio) {
      audio = document.createElement("audio");
      audio.dataset.audio = targetId;
      audio.autoplay = true;
      audioContainer.appendChild(audio);
    }
    audio.srcObject = streams[0];
  };

  connection.onconnectionstatechange = () => {
    if (["failed", "closed", "disconnected"].includes(connection.connectionState)) {
      removeParticipant(targetId);
    }
  };
  return connection;
}

async function createOffer(targetId) {
  const connection = createConnection(targetId);
  const offer = await connection.createOffer();
  await connection.setLocalDescription(offer);
  socket.send(JSON.stringify({ type: "offer", target: targetId, offer }));
}

async function receiveOffer(message) {
  const connection = createConnection(message.sender);
  await connection.setRemoteDescription(message.offer);
  const answer = await connection.createAnswer();
  await connection.setLocalDescription(answer);
  socket.send(JSON.stringify({ type: "answer", target: message.sender, answer }));
}

async function receiveAnswer(message) {
  const connection = peerConnections.get(message.sender);
  if (connection) await connection.setRemoteDescription(message.answer);
}

async function receiveIce(message) {
  const connection = peerConnections.get(message.sender);
  if (connection && message.candidate) {
    await connection.addIceCandidate(message.candidate);
  }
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
  document.querySelectorAll("audio").forEach((audio) => {
    audio.muted = !audio.muted;
  });
  speakerButton.classList.toggle("active");
  showToast(audioContainer.querySelector("audio")?.muted ? "Speaker muted" : "Speaker on");
});

leaveButton.addEventListener("click", () => {
  socket?.close();
  peerConnections.forEach((connection) => connection.close());
  peerConnections.clear();
  localStream?.getTracks().forEach((track) => track.stop());
  participants.replaceChildren();
  roomCard.classList.add("hidden");
  joinCard.classList.remove("hidden");
  joinButton.disabled = false;
  connectionStatus.classList.remove("online");
  connectionText.textContent = "Offline";
  history.replaceState({}, "", location.pathname);
});

copyInvite.addEventListener("click", async () => {
  const invite = `${location.origin}${location.pathname}?room=${encodeURIComponent(roomId)}`;
  await navigator.clipboard.writeText(invite);
  showToast("Invite link copied");
});
