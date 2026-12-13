const roomGrid = document.querySelector("#roomGrid");
const voiceRoom = document.querySelector("#voiceRoom");
const seatGrid = document.querySelector("#seatGrid");
const sheet = document.querySelector("#sheet");
const overlay = document.querySelector("#overlay");
const toast = document.querySelector("#toast");

const rooms = [
  { name:"Hesa", id:"3337333", seats:9, people:1500, theme:"gold", color:"woman" },
  { name:"Salman Khan", id:"480000", seats:10, people:1196, theme:"silver", country:"🇵🇰", color:"man" },
  { name:"Janda", id:"3484762", seats:2, people:887, theme:"art", country:"🇧🇩", color:"art" },
  { name:"Manager", id:"450000", seats:5, people:864, theme:"gold", country:"🇵🇰", color:"suit" }
];

const seats = [
  { name:"Hesa", color:"woman", host:true },
  { name:"Rima", color:"woman" },
  { name:"Salman", color:"man" },
  { name:"Kamal", color:"man" },
  { name:"Nila", color:"woman" },
  { name:"Arif", color:"man" },
  { name:"Maya", color:"woman" },
  { name:"Rafi", color:"man" },
  { name:"Sia", color:"woman" },
  { name:"Open", color:"open" }
];

function renderRooms() {
  roomGrid.innerHTML = rooms.map((room) => `
    <article class="room-card ${room.theme}" tabindex="0" data-room="${room.name}">
      <div class="room-cover ${room.color}">
        ${room.theme === "art" ? '<div class="art-name">JANDA</div>' : ""}
      </div>
      <div class="room-frame">
        ${room.country ? `<span class="room-country">${room.country}</span>` : ""}
        <b>ID ${room.id}</b>
      </div>
      <div class="room-stats"><span>♩</span><span>♟ ${room.people}</span></div>
      <div class="room-foot"><span class="seat-count">${room.seats}</span><strong>${room.name}</strong></div>
    </article>
  `).join("");

  document.querySelectorAll(".room-card").forEach((card) => {
    card.addEventListener("click", () => openRoom(card.dataset.room));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter") openRoom(card.dataset.room);
    });
  });
}

function renderSeats() {
  seatGrid.innerHTML = seats.map((seat, index) => `
    <button class="seat ${seat.color === "open" ? "empty" : ""}" data-seat="${index}">
      <span class="avatar ${seat.color}">
        ${seat.host ? '<i class="crown">♛</i>' : ""}
        ${seat.color === "open" ? "+" : ""}
      </span>
      ${seat.color !== "open" ? `<strong>${seat.name}</strong>` : "<strong>Empty</strong>"}
      ${seat.color !== "open" ? '<small class="mic-state">🎙</small>' : ""}
    </button>
  `).join("");

  document.querySelectorAll(".seat").forEach((seat) => {
    seat.addEventListener("click", () => openSeatMenu(Number(seat.dataset.seat)));
  });
}

function openRoom(name) {
  document.querySelector("#roomTitle").textContent = name;
  voiceRoom.classList.add("open");
  voiceRoom.setAttribute("aria-hidden", "false");
  renderSeats();
  showToast(`${name} রুমে যোগ দিলেন`);
}

function closeVoiceRoom() {
  voiceRoom.classList.remove("open");
  voiceRoom.setAttribute("aria-hidden", "true");
  showToast("রুম ছেড়েছেন");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function openSheet(title, html) {
  document.querySelector("#sheetTitle").textContent = title;
  document.querySelector("#sheetBody").innerHTML = html;
  sheet.classList.add("open");
  overlay.classList.add("open");
  sheet.setAttribute("aria-hidden", "false");
}

function closeSheet() {
  sheet.classList.remove("open");
  overlay.classList.remove("open");
  sheet.setAttribute("aria-hidden", "true");
}

function openSeatMenu(index) {
  const seat = seats[index];
  if (seat.color === "open") {
    openSheet("Choose seat", `
      <div class="menu-list">
        <button data-action="take-seat" data-seat="${index}">Sit in this seat</button>
        <button data-action="request-mic">Request microphone</button>
      </div>
    `);
    return;
  }
  openSheet(seat.name, `
    <div class="profile-mini">
      <span class="avatar ${seat.color}"></span>
      <div><strong>${seat.name}</strong><small>${seat.host ? "Room Host" : "Member"}</small></div>
    </div>
    <div class="menu-list">
      <button data-action="dm">Private message</button>
      <button data-action="gift">Send gift</button>
      <button data-action="follow">Follow</button>
      ${seat.host ? "" : '<button data-action="mute-seat">Mute member</button><button data-action="kick-seat" class="danger">Kick from room</button>'}
      <button data-action="block" class="danger">Block & report</button>
    </div>
  `);
}

const chatMessages = [
  { name:"Rima", text:"Welcome to the room 👋", mine:false },
  { name:"Salman", text:"Nice room!", mine:false }
];

function openChat() {
  openSheet("Room chat", `
    <div class="chat-list" id="chatList">
      ${chatMessages.map((message) => `<div class="chat-message ${message.mine ? "mine" : ""}"><b>${message.name}</b><span>${message.text}</span></div>`).join("")}
    </div>
    <form class="chat-form" id="chatForm">
      <input id="chatInput" placeholder="Write a message..." maxlength="120" />
      <button type="submit">➤</button>
    </form>
  `);
  setTimeout(() => document.querySelector("#chatInput")?.focus(), 100);
  document.querySelector("#chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.querySelector("#chatInput");
    if (!input.value.trim()) return;
    chatMessages.push({ name:"You", text:input.value.trim(), mine:true });
    document.querySelector("#chatList").insertAdjacentHTML("beforeend", `<div class="chat-message mine"><b>You</b><span>${escapeHtml(input.value.trim())}</span></div>`);
    input.value = "";
  });
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[char]);
}

renderRooms();

document.querySelector("#closeRoom").addEventListener("click", closeVoiceRoom);
document.querySelector("#leaveRoom").addEventListener("click", closeVoiceRoom);
document.querySelector("#closeSheet").addEventListener("click", closeSheet);
overlay.addEventListener("click", closeSheet);
document.querySelector("#openChat").addEventListener("click", openChat);

document.querySelector("#openGift").addEventListener("click", () => openSheet("Send a gift", `
  <div class="gift-grid">
    ${[["🌹","Rose","10"],["👑","Crown","50"],["💎","Diamond","100"],["🚗","Sports Car","500"]].map(([icon,name,price]) => `
      <button data-action="send-gift" data-gift="${name}">
        <span>${icon}</span><strong>${name}</strong><small>🪙 ${price}</small>
      </button>
    `).join("")}
  </div>
`));

document.querySelector("#raiseHand").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("raised");
  showToast(event.currentTarget.classList.contains("raised") ? "Microphone request sent" : "Microphone request cancelled");
});

document.querySelector("#micControl").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("active");
  event.currentTarget.querySelector("small").textContent = event.currentTarget.classList.contains("active") ? "Unmute" : "Mute";
  showToast(event.currentTarget.classList.contains("active") ? "Microphone muted" : "Microphone on");
});

document.querySelector("#speakerControl").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("active");
  showToast(event.currentTarget.classList.contains("active") ? "Speaker muted" : "Speaker on");
});

document.querySelector("#roomSettings").addEventListener("click", () => openSheet("Room settings", `
  <div class="settings-list">
    <label>Room name <input value="${document.querySelector("#roomTitle").textContent}" /></label>
    <label>Country <select><option>Bangladesh</option><option>Pakistan</option><option>Indonesia</option></select></label>
    <label>Room privacy <select><option>Public</option><option>Private</option><option>Friends only</option></select></label>
    <label class="switch-row"><span>Locked seats</span><input type="checkbox" /></label>
  </div>
`));

document.querySelector("#roomMenu").addEventListener("click", () => openSheet("Room management", `
  <div class="menu-list">
    <button data-action="admins">Manage admins</button>
    <button data-action="invite">Invite friends</button>
    <button data-action="blocked">Block list</button>
    <button data-action="report" class="danger">Report room</button>
  </div>
`));

document.querySelector("#shareRoom").addEventListener("click", async () => {
  const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(document.querySelector("#roomTitle").textContent)}`;
  try { await navigator.clipboard.writeText(url); } catch {}
  showToast("Room link copied");
});

document.querySelector("#createRoom").addEventListener("click", () => openSheet("Create room", `
  <div class="settings-list">
    <label>Room name <input placeholder="My Voice Room" /></label>
    <label>Room privacy <select><option>Public</option><option>Private</option></select></label>
    <button class="primary" id="createNow">Create room</button>
  </div>
`));

document.querySelectorAll("[data-panel]").forEach((button) => {
  button.addEventListener("click", () => openSheet(button.dataset.panel === "search" ? "Search" : "Ranking", `
    ${button.dataset.panel === "search" ? '<input class="search-box" placeholder="Search room or user" />' : '<div class="ranking-list"><b>1. Hesa</b><b>2. Salman Khan</b><b>3. Manager</b></div>'}
  `));
});

sheet.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (!action) return;
  if (action === "take-seat") {
    const index = Number(event.target.closest("[data-action]").dataset.seat);
    seats[index] = { name:"You", color:"woman" };
    closeSheet();
    renderSeats();
    showToast("আপনি সিটে বসেছেন");
  } else if (action === "send-gift") {
    closeSheet();
    showToast(`${event.target.closest("[data-action]").dataset.gift} gift sent`);
  } else if (action === "dm") {
    openChat();
  } else if (action === "invite") {
    closeSheet();
    showToast("Invite link copied");
  } else if (action === "kick-seat" || action === "mute-seat") {
    closeSheet();
    showToast(action === "mute-seat" ? "Member muted" : "Member kicked");
  } else if (action === "block") {
    closeSheet();
    showToast("User blocked and reported");
  } else if (action === "follow") {
    showToast("You are now following");
  } else if (action === "report") {
    closeSheet();
    showToast("Room report submitted");
  } else {
    showToast("Feature opened");
  }
});
