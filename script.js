let contacts = JSON.parse(localStorage.getItem("sheGuardContacts")) || [];
const ringtone = document.getElementById("ringtone");
let journeyTimer, graceTimer, isTracking = false;

document.addEventListener("DOMContentLoaded", renderContacts);

// --- NAVIGATION ---
function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
    window.scrollTo(0, 0);
}

// --- SAFE JOURNEY (DEADMAN SWITCH) ---
function initiateTracking() {
    const mins = parseInt(document.getElementById('walkDuration').value);
    if (!mins || mins <= 0) return alert("Please enter minutes.");

    document.getElementById('safeWalkInputs').style.display = 'none';
    document.getElementById('activeTracking').style.display = 'block';
    
    isTracking = true;
    let sec = mins * 60;
    
    journeyTimer = setInterval(() => {
        sec--;
        updateTimerUI(sec);
        if (sec <= 0) {
            clearInterval(journeyTimer);
            startGracePeriod();
        }
    }, 1000);
}

function startGracePeriod() {
    alert("Time up! Confirm your safety within 30 mins or SOS will be sent.");
    document.getElementById('trackingStatus').innerText = "Grace Period Active!";
    document.getElementById('trackingTimer').style.color = "#ff3b30";
    
    let gSec = 30 * 60;
    graceTimer = setInterval(() => {
        gSec--;
        updateTimerUI(gSec);
        if (gSec <= 0) {
            clearInterval(graceTimer);
            if (isTracking) activateSOS();
        }
    }, 1000);
}

function updateTimerUI(s) {
    let m = Math.floor(s / 60).toString().padStart(2, '0');
    let sc = (s % 60).toString().padStart(2, '0');
    document.getElementById('trackingTimer').innerText = `${m}:${sc}`;
}

function confirmSafety() {
    clearInterval(journeyTimer); clearInterval(graceTimer);
    isTracking = false;
    if (contacts.length > 0) {
        window.location.href = `https://wa.me/${contacts[0].num}?text=✅ Reached safely! Tracking stopped.`;
    }
    goHome();
}

function stopAndExit() {
    if (isTracking && !confirm("Stop safety monitoring?")) return;
    clearInterval(journeyTimer); clearInterval(graceTimer);
    isTracking = false;
    goHome();
}

// --- SAFEST PATH (MAIN ROADS) ---
function getSafeRoute() {
    const start = document.getElementById('pathStart').value;
    const end = document.getElementById('pathEnd').value;
    if (!end) return alert("Enter destination");
    
    const url = `https://www.google.com/maps?q=${start}+to+${end}&directionsmode=driving&output=embed`;
    document.getElementById('path-map').innerHTML = `<iframe width="100%" height="100%" src="${url}"></iframe>`;
}

// --- SOS & VOICE ---
function activateSOS() {
    if (contacts.length === 0) return alert("Add emergency contacts first!");
    showScreen("sosScreen");
    navigator.geolocation.getCurrentPosition(pos => {
        const link = `https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`;
        window.location.href = `https://wa.me/${contacts[0].num}?text=🚨 SOS! EMERGENCY. My Location: ${link}`;
    }, () => alert("Enable GPS!"), { enableHighAccuracy: true });
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.onresult = (e) => {
        if (e.results[e.results.length-1][0].transcript.toLowerCase().includes("help")) activateSOS();
    };
    function toggleListening() {
        rec.start(); 
        document.getElementById("micIcon").style.color = "#ff2d55";
        document.getElementById("voiceStatusText").innerText = "Listening for 'Help'...";
    }
}

// --- CORE UTILS ---
function addContact() {
    const name = document.getElementById("contactName").value;
    const num = document.getElementById("contactNumber").value.replace(/\D/g,'');
    if(!name || !num) return alert("Enter details");
    contacts.push({name, num});
    localStorage.setItem("sheGuardContacts", JSON.stringify(contacts));
    renderContacts();
}

function renderContacts() {
    const l = document.getElementById("contactList"); l.innerHTML = "";
    contacts.forEach((c, i) => l.innerHTML += `<li class="contact-item">${c.name} (${c.num}) <button onclick="contacts.splice(${i},1);localStorage.setItem('sheGuardContacts',JSON.stringify(contacts));renderContacts()">Remove</button></li>`);
}

function openFakeCall() {
    showScreen("fakeCall");
    const l = document.getElementById("callerList"); l.innerHTML = "";
    ["Mom", "Police", "Dad"].forEach(n => {
        let d = document.createElement("div"); d.className="card"; d.innerText=n;
        d.onclick=() => { document.getElementById("displayCallerName").innerText=n; showScreen("incomingCallScreen"); ringtone.play(); };
        l.appendChild(d);
    });
}

function endCall() { ringtone.pause(); ringtone.currentTime = 0; goHome(); }
function acceptCall() { ringtone.pause(); goHome(); }
function goHome() { 
    document.getElementById('safeWalkInputs').style.display = 'block';
    document.getElementById('activeTracking').style.display = 'none';
    showScreen("home"); 
}