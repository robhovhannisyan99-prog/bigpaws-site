/* Big Paws — Lightweight Storybook Interactions
   No cookies, no analytics, no storage, no external calls. */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* 1. Respect prefers-reduced-motion on any silent background gameplay video */
  const syncMotionVideos = () => {
    document.querySelectorAll("video[data-motion-video]").forEach((v) => {
      if (reduceMotion.matches) {
        v.pause();
        v.removeAttribute("autoplay");
      }
    });
  };
  syncMotionVideos();
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", syncMotionVideos);
  }

  /* 2. Lazy play silent gameplay loop only when visible */
  if ("IntersectionObserver" in window) {
    const vidObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        const v = e.target;
        if (reduceMotion.matches) return;
        if (e.isIntersecting) {
          if (!v.src && v.dataset.src) v.src = v.dataset.src;
          v.play().catch(() => {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.25 });
    document.querySelectorAll("video[data-motion-video]").forEach((v) => vidObs.observe(v));
  }

  /* 3. Click-to-load Storybook Trailer (loads video ONLY after tap) */
  const trailerBtn = document.getElementById("trailer-play-btn");
  const trailerStage = document.getElementById("trailer-stage");
  if (trailerBtn && trailerStage) {
    trailerBtn.addEventListener("click", () => {
      const src = trailerBtn.getAttribute("data-video-src");
      const poster = trailerBtn.getAttribute("data-poster");
      if (!src) return;
      const video = document.createElement("video");
      video.className = "trailer-video";
      video.controls = true;
      video.playsInline = true;
      video.preload = "auto";
      if (poster) video.poster = poster;
      video.setAttribute("aria-label", "Big Paws storybook trailer with narrator");
      video.src = src;
      trailerStage.innerHTML = "";
      trailerStage.appendChild(video);
      video.play().catch(() => {});
      video.focus();
    });
  }

  /* 4. Signature Scroll Effect: Cracks grow across dividers & paw-prints step down */
  const cracks = document.querySelectorAll(".scroll-crack");
  const paws = document.querySelectorAll(".paw-step");
  if (!reduceMotion.matches && ("IntersectionObserver" in window)) {
    const crackObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-cracked");
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.1 });
    cracks.forEach((c) => crackObs.observe(c));

    const pawObs = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-stepped");
        }
      });
    }, { rootMargin: "0px 0px -15% 0px", threshold: 0.1 });
    paws.forEach((p) => pawObs.observe(p));
  } else {
    cracks.forEach((c) => c.classList.add("is-cracked"));
    paws.forEach((p) => p.classList.add("is-stepped"));
  }

  /* 5. Signature Tap Effect: Acoustic rings spread in the ice on tap */
  document.addEventListener("pointerdown", (ev) => {
    if (reduceMotion.matches) return;
    if (ev.button && ev.button !== 0) return;
    const t = ev.target;
    if (t && t.closest && t.closest("a, button, summary, video, #ice-patch-btn")) return;
    const ring = document.createElement("span");
    ring.className = "tap-ring";
    ring.setAttribute("aria-hidden", "true");
    ring.style.left = `${ev.clientX}px`;
    ring.style.top = `${ev.clientY}px`;
    document.body.appendChild(ring);
    ring.addEventListener("animationend", () => ring.remove(), { once: true });
  }, { passive: true });

  /* 6. Interactive Ice Toy: Tap to crack -> breaks with splash & fish pops out */
  const patchBtn = document.getElementById("ice-patch-btn");
  const soundBtn = document.getElementById("toy-sound-btn");
  const resetBtn = document.getElementById("toy-reset-btn");
  const statusEl = document.getElementById("icetoy-status");

  if (patchBtn && statusEl) {
    let taps = 0;
    let soundOn = false;
    let audioCtx = null;

    const fishes = [
      { name: "Capelin", pts: 10 },
      { name: "Polar cod", pts: 20 },
      { name: "Arctic char", pts: 25 },
      { name: "Lumpfish", pts: 40 },
      { name: "Sculpin (by the tail!)", pts: 50 },
      { name: "Wolffish (by the tail!)", pts: 75 }
    ];
    let fishIndex = 0;

    const playSound = (kind) => {
      if (!soundOn) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const now = audioCtx.currentTime;

        if (kind === "crack") {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(920 + taps * 180, now);
          osc.frequency.exponentialRampToValueAtTime(190, now + 0.09);
          gain.gain.setValueAtTime(0.18, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
          osc.connect(gain).connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.1);
        } else if (kind === "splash") {
          /* Gentle water splash noise + happy marimba catch chime */
          const bufSize = audioCtx.sampleRate * 0.24;
          const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < bufSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
          }
          const noise = audioCtx.createBufferSource();
          const filter = audioCtx.createBiquadFilter();
          const nGain = audioCtx.createGain();
          filter.type = "bandpass";
          filter.frequency.value = 680;
          nGain.gain.value = 0.22;
          noise.buffer = buf;
          noise.connect(filter).connect(nGain).connect(audioCtx.destination);
          noise.start(now);

          [523.25, 659.25, 783.99].forEach((freq, idx) => {
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.type = "sine";
            o.frequency.setValueAtTime(freq, now + 0.06 + idx * 0.07);
            g.gain.setValueAtTime(0.14, now + 0.06 + idx * 0.07);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.28 + idx * 0.07);
            o.connect(g).connect(audioCtx.destination);
            o.start(now + 0.06 + idx * 0.07);
            o.stop(now + 0.3 + idx * 0.07);
          });
        }
      } catch {}
    };

    if (soundBtn) {
      soundBtn.addEventListener("click", () => {
        soundOn = !soundOn;
        soundBtn.setAttribute("aria-pressed", String(soundOn));
        soundBtn.querySelector(".sound-state").textContent = soundOn ? "Sound: On" : "Sound: Off";
      });
    }

    const stageLayers = [
      document.getElementById("toy-crack-1"),
      document.getElementById("toy-crack-2"),
      document.getElementById("toy-crack-3"),
      document.getElementById("toy-splash-group")
    ];
    const fishPopGroup = document.getElementById("toy-fish-group");
    const intactSurface = document.getElementById("toy-ice-intact");

    const updateToy = () => {
      stageLayers.forEach((el, idx) => {
        if (!el) return;
        el.style.display = taps > idx ? "block" : "none";
      });
      if (intactSurface) {
        intactSurface.setAttribute("fill", taps === 0 ? "#f4fbff" : taps === 1 ? "#dff2fc" : taps === 2 ? "#bce5fa" : "#8fd4f6");
      }
      if (taps === 0) {
        statusEl.textContent = "Tap the ice patch to test how thick it is.";
        if (resetBtn) resetBtn.hidden = true;
        if (fishPopGroup) fishPopGroup.classList.remove("fish-popped");
      } else if (taps === 1) {
        statusEl.textContent = "Crick! First crack. A shadow just moved underneath...";
      } else if (taps === 2) {
        statusEl.textContent = "Creak! Dark thin ice—don't stand still too long!";
      } else if (taps === 3) {
        statusEl.textContent = "Glass-thin! One more tap...";
      } else if (taps >= 4) {
        const caught = fishes[fishIndex % fishes.length];
        fishIndex++;
        if (fishPopGroup && !reduceMotion.matches) {
          fishPopGroup.classList.remove("fish-popped");
          void fishPopGroup.offsetWidth;
          fishPopGroup.classList.add("fish-popped");
        }
        statusEl.textContent = `Splash! Up pops a ${caught.name} (${caught.pts} pts + 10 mid-air bonus)!`;
        if (resetBtn) resetBtn.hidden = false;
      }
    };

    patchBtn.addEventListener("click", () => {
      if (taps >= 4) return;
      taps++;
      playSound(taps >= 4 ? "splash" : "crack");
      updateToy();
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        taps = 0;
        updateToy();
        patchBtn.focus();
      });
    }

    updateToy();
  }
})();
