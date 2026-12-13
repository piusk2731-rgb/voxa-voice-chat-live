const pages = {
  home: document.querySelector("#homePage"),
  discover: document.querySelector("#discoverPage"),
  moments: document.querySelector("#momentsPage"),
  profile: document.querySelector("#profilePage")
};

const voicePage = document.querySelector("#voicePage");
const seatGrid = document.querySelector("#seatGrid");
const sheet = document.querySelector("#sheet");
const overlay = document.querySelector("#overlay");
const toast = document.querySelector("#toast");
const bottomNav = document.querySelector("#bottomNav");
const authScreen = document.querySelector("#authScreen");
const signupForm = document.querySelector("#signupForm");
const musicPicker = document.querySelector("#musicPicker");
const roomAudio = document.querySelector("#roomAudio");

const savedAccount = JSON.parse(localStorage.getItem("sarachat-account") || "null");
if (savedAccount) authScreen?.classList.add("hidden");

let activeRoom = "Hesa";
const seats = [
  { name:"Hesa", type:"woman", host:true },
  { name:"Rima", type:"woman" },
  { name:"Salman", type:"man" },
  { name:"Kamal", type:"man" },
  { name:"Nila", type:"woman" },
  { name:"Arif", type:"man" },
  { name:"Maya", type:"woman" },
  { name:"Rafi", type:"man" },
  { name:"Sia", type:"woman" },
  { name:"Empty", type:"empty" }
];

function showToast(text) {
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function showPage(name) {
  Object.entries(pages).forEach(([key, page]) => page.classList.toggle("active", key === name));
  bottomNav.querySelectorAll("button").forEach((button) => button.classList.toggle("active", button.dataset.page === name));
  bottomNav.hidden = false;
}

document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;
    if (page === "games") {
      openSheet("Games", `<div class="menu-list"><button>Spin Wheel</button><button>Lucky Number</button><button>Coin Seller</button></div>`);
      return;
    }
    showPage(page);
  });
});

document.querySelectorAll("[data-home]").forEach((button) => button.addEventListener("click", () => showPage("home")));

document.querySelectorAll(".room-hotspot").forEach((hotspot) => {
  hotspot.addEventListener("click", () => openRoom(hotspot.dataset.room));
});

document.querySelectorAll(".discover-list button").forEach((button) => {
  button.addEventListener("click", () => openRoom(button.closest("article").querySelector("b").textContent));
});

function renderSeats() {
  seatGrid.innerHTML = seats.map((seat, index) => `
    <button class="seat" data-seat="${index}">
      <span class="seat-avatar ${seat.type}">
        ${seat.host ? '<i class="seat-crown">♛</i>' : ""}
        ${seat.type === "empty" ? "+" : ""}
      </span>
      <strong>${seat.name}</strong>
      ${seat.type !== "empty" ? '<small class="seat-mic">🎙</small>' : ""}
    </button>
  `).join("");

  seatGrid.querySelectorAll(".seat").forEach((button) => {
    button.addEventListener("click", () => openSeatMenu(Number(button.dataset.seat)));
  });
}

function openRoom(name) {
  activeRoom = name;
  document.querySelector("#voiceTitle").textContent = name;
  voicePage.classList.add("open");
  voicePage.setAttribute("aria-hidden", "false");
  bottomNav.hidden = true;
  renderSeats();
  showToast(`${name} রুমে যোগ দিলেন`);
}

document.querySelector("#voiceBack").addEventListener("click", leaveRoom);
document.querySelector("#leaveButton").addEventListener("click", leaveRoom);
function leaveRoom() {
  voicePage.classList.remove("open");
  voicePage.setAttribute("aria-hidden", "true");
  bottomNav.hidden = false;
  showToast("রুম ছেড়েছেন");
}

function openSeatMenu(index) {
  const seat = seats[index];
  if (seat.type === "empty") {
    openSheet("Choose seat", `<div class="menu-list"><button data-action="take-seat" data-index="${index}">Sit in this seat</button><button data-action="hand">Request microphone</button></div>`);
    return;
  }
  openSheet(seat.name, `
    <div class="menu-list">
      <button data-action="dm">Private message</button>
      <button data-action="gift">Send gift</button>
      <button data-action="follow">Follow</button>
      ${seat.host ? "" : '<button data-action="mute">Mute member</button><button data-action="kick" class="danger">Kick from room</button>'}
      <button data-action="block" class="danger">Block & report</button>
    </div>
  `);
}

function openSheet(title, body) {
  document.querySelector("#sheetTitle").textContent = title;
  document.querySelector("#sheetBody").innerHTML = body;
  sheet.classList.add("open");
  overlay.classList.add("open");
}
function closeSheet() {
  sheet.classList.remove("open");
  overlay.classList.remove("open");
}
document.querySelector("#closeSheet").addEventListener("click", closeSheet);
overlay.addEventListener("click", closeSheet);

document.querySelector("#raiseHand").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("active");
  showToast(event.currentTarget.classList.contains("active") ? "Microphone request sent" : "Request cancelled");
});
document.querySelector("#micButton").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("active");
  event.currentTarget.querySelector("small").textContent = event.currentTarget.classList.contains("active") ? "Unmute" : "Mute";
  showToast(event.currentTarget.classList.contains("active") ? "Microphone muted" : "Microphone on");
});
document.querySelector("#speakerButton").addEventListener("click", (event) => {
  event.currentTarget.classList.toggle("active");
  showToast(event.currentTarget.classList.contains("active") ? "Speaker muted" : "Speaker on");
});

document.querySelector("#giftButton").addEventListener("click", () => openSheet("Send gift", `
  <div class="gift-grid">
    <button data-gift="Rose"><span>🌹</span><small>10 coins</small></button>
    <button data-gift="Crown"><span>👑</span><small>50 coins</small></button>
    <button data-gift="Diamond"><span>💎</span><small>100 coins</small></button>
    <button data-gift="Car"><span>🚗</span><small>500 coins</small></button>
  </div>
`));

document.querySelector("#chatButton").addEventListener("click", () => openSheet("Room chat", `
  <div class="chat-list" id="chatList">
    <div class="chat-message"><b>Rima</b><span>Welcome to the room 👋</span></div>
    <div class="chat-message"><b>Salman</b><span>Nice room!</span></div>
  </div>
  <form class="chat-form" id="chatForm"><input id="chatInput" maxlength="120" placeholder="Write a message..." /><button>➤</button></form>
`));
sheet.addEventListener("submit", (event) => {
  if (event.target.id !== "chatForm") return;
  event.preventDefault();
  const input = document.querySelector("#chatInput");
  if (!input.value.trim()) return;
  document.querySelector("#chatList").insertAdjacentHTML("beforeend", `<div class="chat-message mine"><b>You</b><span>${escapeHtml(input.value.trim())}</span></div>`);
  input.value = "";
});

document.querySelector("#settingsButton").addEventListener("click", () => openSheet("Room settings", `
  <div class="settings-list">
    <label>Room name<input value="${activeRoom}" /></label>
    <label>Privacy<select><option>Public</option><option>Private</option><option>Friends only</option></select></label>
  </div>
`));

document.querySelector("#voiceMenu").addEventListener("click", () => openSheet("Room management", `
  <div class="menu-list"><button>Manage admins</button><button>Invite friends</button><button>Block list</button><button class="danger">Report room</button></div>
`));

document.querySelector("#shareButton").addEventListener("click", async () => {
  const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(activeRoom)}`;
  try { await navigator.clipboard.writeText(url); } catch {}
  showToast("Room link copied");
});

document.querySelector(".edit-profile")?.addEventListener("click", () => openSheet("Edit Profile", `<div class="settings-list"><label>Name<input value="Pius" /></label><label>Bio<input placeholder="About me" /></label></div>`));

sheet.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  const gift = event.target.closest("[data-gift]")?.dataset.gift;
  if (gift) { closeSheet(); showToast(`${gift} gift sent`); }
  if (action === "take-seat") {
    const index = Number(event.target.dataset.index);
    seats[index] = { name:"You", type:"woman" };
    closeSheet();
    renderSeats();
    showToast("আপনি সিটে বসেছেন");
  } else if (action) {
    closeSheet();
    showToast(action === "dm" ? "Private chat opened" : action === "block" ? "User blocked and reported" : "Done");
  }
});

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" })[char]);
}

signupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#signupName").value.trim();
  const email = document.querySelector("#signupEmail").value.trim();
  if (!name || !email) return;
  const account = { name, email, id: String(Math.floor(100000 + Math.random() * 900000)) };
  localStorage.setItem("sarachat-account", JSON.stringify(account));
  applyAccount(account);
  authScreen.classList.add("hidden");
  showToast(`Welcome, ${name}`);
});

document.querySelector("#gmailButton").addEventListener("click", () => {
  const emailInput = document.querySelector("#signupEmail");
  emailInput.focus();
  emailInput.click();
  showToast("Choose or enter your Gmail account");
});

function applyAccount(account) {
  const profileName = document.querySelector(".profile-hero h2");
  const profileId = document.querySelector(".profile-hero p");
  if (profileName) profileName.textContent = account.name;
  if (profileId) profileId.textContent = `ID: ${account.id}`;
  const profileSettings = document.querySelector(".profile-avatar");
  if (profileSettings) profileSettings.title = account.email;
}

if (savedAccount) applyAccount(savedAccount);

document.querySelector(".edit-profile")?.addEventListener("click", () => {
  const account = JSON.parse(localStorage.getItem("sarachat-account") || "null") || { name:"Pius", email:"", id:"731421" };
  openSheet("Edit Profile", `
    <div class="settings-list">
      <label>Display name<input id="profileNameInput" value="${escapeHtml(account.name)}" maxlength="30" /></label>
      <label>Gmail<input type="email" value="${escapeHtml(account.email)}" autocomplete="email" /></label>
      <button class="signup-button" id="saveProfile" style="margin-top:8px">Save changes</button>
    </div>
  `);
  document.querySelector("#saveProfile").addEventListener("click", () => {
    const name = document.querySelector("#profileNameInput").value.trim();
    if (!name) return;
    const updated = { ...account, name };
    localStorage.setItem("sarachat-account", JSON.stringify(updated));
    applyAccount(updated);
    closeSheet();
    showToast("Profile updated");
  });
});

const discoverSearch = document.querySelector(".search-box input");
const discoverItems = [...document.querySelectorAll(".discover-list article")];
discoverSearch?.addEventListener("input", () => {
  const query = discoverSearch.value.trim().toLowerCase();
  discoverItems.forEach((item) => {
    const name = item.querySelector("b").textContent.toLowerCase();
    const id = (item.dataset.id || "").toLowerCase();
    const text = item.querySelector("small").textContent.toLowerCase();
    item.hidden = Boolean(query) && !name.includes(query) && !id.includes(query) && !text.includes(query);
  });
});

document.querySelector(".add-moment")?.addEventListener("click", () => openSheet("Add moment", `
  <div class="settings-list">
    <label>Moment text<input id="momentText" placeholder="What's happening?" maxlength="120" /></label>
    <button class="signup-button" id="publishMoment">Publish moment</button>
  </div>
`));

sheet.addEventListener("click", (event) => {
  if (event.target.id === "publishMoment") {
    const text = document.querySelector("#momentText").value.trim();
    if (!text) return;
    const account = JSON.parse(localStorage.getItem("sarachat-account") || "null") || { name:"Pius" };
    document.querySelector(".moment-list").insertAdjacentHTML("afterbegin", `
      <article class="moment-card">
        <header><div class="moment-avatar woman"></div><div><b>${escapeHtml(account.name)}</b><small>Just now</small></div></header>
        <div class="moment-photo woman" style="height:180px;display:grid;place-items:center;font-size:18px;text-align:center;padding:20px">${escapeHtml(text)}</div>
        <footer><button>♡ <span>0</span></button><button>💬 <span>0</span></button><button>↗</button></footer>
      </article>
    `);
    closeSheet();
    showToast("Moment published");
  }
});

document.querySelector("#musicButton")?.addEventListener("click", () => openSheet("Room music", `
  <div class="music-player" id="musicPlayer">
    <button id="pickMusic" type="button">＋</button>
    <div class="music-info"><b id="musicTitle">Choose a song</b><small id="musicStatus">Phone music library</small></div>
  </div>
  <input class="music-progress" id="musicProgress" type="range" min="0" max="100" value="0" />
`));

musicPicker.addEventListener("change", () => {
  const file = musicPicker.files?.[0];
  if (!file) return;
  if (roomAudio.src) URL.revokeObjectURL(roomAudio.src);
  roomAudio.src = URL.createObjectURL(file);
  roomAudio.play().catch(() => showToast("Tap play to start the song"));
  document.querySelector("#musicTitle").textContent = file.name.replace(/\.[^/.]+$/, "");
  document.querySelector("#musicStatus").textContent = "Playing in this room";
  document.querySelector("#musicPlayer").insertAdjacentHTML("beforeend", `<button id="toggleMusic" type="button">Ⅱ</button>`);
});

sheet.addEventListener("click", (event) => {
  if (event.target.closest("#pickMusic")) musicPicker.click();
  if (event.target.closest("#toggleMusic")) {
    if (roomAudio.paused) roomAudio.play();
    else roomAudio.pause();
  }
});

roomAudio.addEventListener("timeupdate", () => {
  const progress = document.querySelector("#musicProgress");
  if (progress && roomAudio.duration) progress.value = String((roomAudio.currentTime / roomAudio.duration) * 100);
});
document.addEventListener("input", (event) => {
  if (event.target.id === "musicProgress" && roomAudio.duration) {
    roomAudio.currentTime = (Number(event.target.value) / 100) * roomAudio.duration;
  }
});
