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
