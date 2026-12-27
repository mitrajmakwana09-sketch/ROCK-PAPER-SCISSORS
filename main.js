
"use strict";

/* =========================================
   RPS ARENA - MAIN JAVASCRIPT
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    initializeLoader();
    initializeMobileMenu();
    initializeTheme();
    initializeScrollEffects();
    initializeAnimations();
    initializeSound();
    initializeNavigation();
    initializeYear();

});


/* =========================================
   PAGE LOADER
========================================= */

function initializeLoader() {

    const loader = document.getElementById("pageLoader");

    if (!loader) return;

    window.addEventListener("load", () => {

        setTimeout(() => {

            loader.classList.add("hidden");

            setTimeout(() => {
                loader.remove();
            }, 600);

        }, 500);

    });

}


/* =========================================
   MOBILE NAVIGATION
========================================= */

function initializeMobileMenu() {

    const menuButton = document.getElementById("menuToggle");
    const navigation = document.getElementById("navMenu");

    if (!menuButton || !navigation) return;

    menuButton.addEventListener("click", () => {

        const isOpen = navigation.classList.toggle("active");

        menuButton.classList.toggle("active", isOpen);

        menuButton.setAttribute("aria-expanded", String(isOpen));

    });

    navigation.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", () => {

            navigation.classList.remove("active");
            menuButton.classList.remove("active");

            menuButton.setAttribute("aria-expanded", "false");

        });

    });

    document.addEventListener("click", event => {

        if (
            !navigation.contains(event.target) &&
            !menuButton.contains(event.target)
        ) {

            navigation.classList.remove("active");
            menuButton.classList.remove("active");

            menuButton.setAttribute("aria-expanded", "false");

        }

    });

}


/* =========================================
   DARK / LIGHT THEME
========================================= */

function initializeTheme() {

    const themeButton = document.getElementById("themeToggle");

    if (!themeButton) return;

    let savedTheme = "dark";

    try {
        savedTheme = localStorage.getItem("rps-theme") || "dark";
    } catch (error) {
        console.warn("Theme preference unavailable.");
    }

    applyTheme(savedTheme);

    themeButton.addEventListener("click", () => {

        const currentTheme =
            document.documentElement.dataset.theme || "dark";

        const newTheme =
            currentTheme === "dark" ? "light" : "dark";

        applyTheme(newTheme);

        try {
            localStorage.setItem("rps-theme", newTheme);
        } catch (error) {
            console.warn("Could not save theme.");
        }

    });

}


function applyTheme(theme) {

    document.documentElement.dataset.theme = theme;

    const themeButton = document.getElementById("themeToggle");

    if (themeButton) {

        themeButton.textContent =
            theme === "dark" ? "☀️" : "🌙";

        themeButton.setAttribute(
            "aria-label",
            theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
        );

    }

}


/* =========================================
   SCROLL EFFECTS
========================================= */

function initializeScrollEffects() {

    const navbar = document.querySelector(".navbar");

    if (!navbar) return;

    function updateNavbar() {

        navbar.classList.toggle(
            "scrolled",
            window.scrollY > 40
        );

    }

    window.addEventListener("scroll", updateNavbar, {
        passive: true
    });

    updateNavbar();

}


/* =========================================
   SCROLL REVEAL ANIMATIONS
========================================= */

function initializeAnimations() {

    const elements = document.querySelectorAll(
        ".reveal, .game-card, .feature-card"
    );

    if (!("IntersectionObserver" in window)) {

        elements.forEach(element => {
            element.classList.add("visible");
        });

        return;

    }

    const observer = new IntersectionObserver((entries, obs) => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("visible");

                obs.unobserve(entry.target);

            }

        });

    }, {
        threshold: 0.12
    });

    elements.forEach(element => {
        observer.observe(element);
    });

}


/* =========================================
   SOUND EFFECTS
========================================= */

let soundEnabled = false;
let audioContext = null;

function initializeSound() {

    const soundButton = document.getElementById("soundToggle");

    if (!soundButton) return;

    soundButton.addEventListener("click", () => {

        soundEnabled = !soundEnabled;

        soundButton.textContent =
            soundEnabled ? "🔊" : "🔇";

        soundButton.setAttribute(
            "aria-pressed",
            String(soundEnabled)
        );

        if (soundEnabled) {
            playSound(600, 0.08);
        }

    });

}


function playSound(frequency = 500, duration = 0.1) {

    if (!soundEnabled) return;

    try {

        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(
            0.08,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);

    } catch (error) {

        console.warn("Sound playback unavailable.");

    }

}


/* =========================================
   NAVIGATION ACTIVE LINK
========================================= */

function initializeNavigation() {

    const currentPath = window.location.pathname;

    document.querySelectorAll(".nav-link").forEach(link => {

        const linkPath = new URL(
            link.href,
            window.location.origin
        ).pathname;

        if (linkPath === currentPath) {

            link.classList.add("active");

        } else {

            link.classList.remove("active");

        }

    });

}


/* =========================================
   CURRENT YEAR
========================================= */

function initializeYear() {

    const yearElement = document.getElementById("currentYear");

    if (yearElement) {

        yearElement.textContent = new Date().getFullYear();

    }

}


/* =========================================
   BACK TO TOP
========================================= */

function scrollToTop() {

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


/* =========================================
   NOTIFICATION
========================================= */

function showNotification(message, type = "success") {

    let notification = document.getElementById("rpsNotification");

    if (!notification) {

        notification = document.createElement("div");

        notification.id = "rpsNotification";

        notification.className = "rps-notification";

        notification.setAttribute("role", "status");

        document.body.appendChild(notification);

    }

    notification.textContent = message;

    notification.dataset.type = type;

    notification.classList.add("show");

    clearTimeout(notification.hideTimer);

    notification.hideTimer = setTimeout(() => {

        notification.classList.remove("show");

    }, 3000);

}


/* =========================================
   EXPORT GLOBAL FUNCTIONS
========================================= */

window.scrollToTop = scrollToTop;
window.showNotification = showNotification;
window.playSound = playSound;
