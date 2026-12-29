/* Senior Helper pay wall
   Is this a scam stays free forever. Every other helper locks until the
   buyer pays $49 for one year through the Stripe payment link.

   TO GO LIVE, fill in two values only:
   1. PAYMENT_LINK: the Stripe payment link for the $49 a year product.
      Set its after payment redirect in Stripe to this site address plus
      ?unlocked=HELPER49 so a buyer lands back here already unlocked.
   2. Nothing else. UNLOCK_CODE below is the shared backup unlock code.
      Paying returns the buyer here already unlocked, so most buyers
      never type it. It exists for a buyer who paid but got stuck before
      the return landed: Mike checks the payment in Stripe, then gives
      her the code to type in by hand. It is also stored in the payment
      link metadata in Stripe for his reference.
*/
(function () {
  "use strict";

  var PAYMENT_LINK = "https://buy.stripe.com/fZu5kE4vt20H5se6Ef1wY00";
  var UNLOCK_CODE = "HELPER49";
  var PRICE_TEXT = "$49 for one year";
  var STORAGE_KEY = "seniorHelperPaidV1";

  // Tile order on the home screen, as rendered by the app bundle.
  // Free tiles: index 1 (Is this a scam), index 8 (Someone I trust),
  // index 9 (Add Senior Helper to your home screen).
  var LOCKED_TILE_INDEXES = [0, 2, 3, 4, 5, 6, 7];
  var FREE_NOTE_LOCKED = "Is this a scam is always free. Everything else is " + PRICE_TEXT + ".";
  var FREE_NOTE_PAID = "You have unlocked all of Senior Helper. Thank you.";

  function isPaid() {
    try { return window.localStorage.getItem(STORAGE_KEY) === "yes"; } catch (e) { return false; }
  }
  function setPaid() {
    try { window.localStorage.setItem(STORAGE_KEY, "yes"); } catch (e) {}
  }
  function normaliseCode(value) {
    return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  // A buyer returning from Stripe lands with ?unlocked=CODE in the address.
  try {
    var params = new URLSearchParams(window.location.search);
    var cameBack = params.get("unlocked");
    if (cameBack && normaliseCode(cameBack) === normaliseCode(UNLOCK_CODE)) {
      setPaid();
      params.delete("unlocked");
      var clean = window.location.pathname + (params.toString() ? "?" + params.toString() : "") + window.location.hash;
      window.history.replaceState(null, "", clean);
    }
  } catch (e) {}

  function speak(text) {
    try {
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  var overlay = null;
  function closeOverlay() {
    if (overlay) { overlay.remove(); overlay = null; }
  }

  function showUnlock() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Unlock Senior Helper");
    overlay.style.cssText = "position:fixed;inset:0;z-index:9999;background:#F7F2FA;overflow:auto;padding:20px;box-sizing:border-box;font-family:Inter,Arial,sans-serif;color:#212121;";

    var panel = document.createElement("div");
    panel.style.cssText = "max-width:560px;margin:24px auto;background:#FFFFFF;border:3px solid #5B2A86;border-radius:18px;padding:28px;box-sizing:border-box;";

    var h = document.createElement("h2");
    h.textContent = "Unlock all of Senior Helper";
    h.style.cssText = "font-size:32px;line-height:1.2;margin:0 0 16px;color:#5B2A86;";
    panel.appendChild(h);

    var p1 = document.createElement("p");
    p1.textContent = "Is this a scam is always free. You never pay for that.";
    p1.style.cssText = "font-size:22px;line-height:1.45;margin:0 0 14px;";
    panel.appendChild(p1);

    var p2 = document.createElement("p");
    p2.textContent = "Everything else opens for " + PRICE_TEXT + ". One payment. No monthly bills. It works on this phone or tablet for the whole year.";
    p2.style.cssText = "font-size:22px;line-height:1.45;margin:0 0 22px;";
    panel.appendChild(p2);

    var listenBtn = document.createElement("button");
    listenBtn.textContent = "Listen";
    listenBtn.style.cssText = "display:block;width:100%;font-size:22px;font-weight:700;padding:16px;margin:0 0 14px;background:#FFFFFF;color:#5B2A86;border:3px solid #5B2A86;border-radius:14px;cursor:pointer;";
    listenBtn.addEventListener("click", function () {
      speak("Unlock all of Senior Helper. Is this a scam is always free. You never pay for that. Everything else opens for " + PRICE_TEXT + ". One payment. No monthly bills.");
    });
    panel.appendChild(listenBtn);

    if (PAYMENT_LINK) {
      var payBtn = document.createElement("a");
      payBtn.textContent = "Pay " + PRICE_TEXT;
      payBtn.href = PAYMENT_LINK;
      payBtn.style.cssText = "display:block;width:100%;font-size:24px;font-weight:700;padding:18px;margin:0 0 14px;background:#5B2A86;color:#FFFFFF;border-radius:14px;cursor:pointer;text-align:center;text-decoration:none;box-sizing:border-box;";
      panel.appendChild(payBtn);
    } else {
      var notYet = document.createElement("p");
      notYet.textContent = "Paying is not switched on yet. Please check back soon.";
      notYet.style.cssText = "font-size:22px;line-height:1.45;margin:0 0 14px;font-weight:700;";
      panel.appendChild(notYet);
    }

    var codeLabel = document.createElement("p");
    codeLabel.textContent = "Already paid and still locked? Type the unlock code you were given.";
    codeLabel.style.cssText = "font-size:20px;line-height:1.45;margin:8px 0 10px;";
    panel.appendChild(codeLabel);

    var codeInput = document.createElement("input");
    codeInput.type = "text";
    codeInput.setAttribute("aria-label", "Unlock code");
    codeInput.autocomplete = "off";
    codeInput.style.cssText = "display:block;width:100%;font-size:24px;padding:14px;margin:0 0 12px;border:3px solid #5B2A86;border-radius:12px;box-sizing:border-box;text-transform:uppercase;";
    panel.appendChild(codeInput);

    var codeMsg = document.createElement("p");
    codeMsg.setAttribute("role", "alert");
    codeMsg.style.cssText = "font-size:20px;line-height:1.4;margin:0 0 12px;color:#8B0000;min-height:28px;";
    panel.appendChild(codeMsg);

    var codeBtn = document.createElement("button");
    codeBtn.textContent = "Unlock with my code";
    codeBtn.style.cssText = "display:block;width:100%;font-size:22px;font-weight:700;padding:16px;margin:0 0 14px;background:#FFFFFF;color:#5B2A86;border:3px solid #5B2A86;border-radius:14px;cursor:pointer;";
    codeBtn.addEventListener("click", function () {
      if (normaliseCode(codeInput.value) === normaliseCode(UNLOCK_CODE)) {
        setPaid();
        closeOverlay();
        refreshHome();
      } else {
        codeMsg.textContent = "That code did not match. Please check the code you were given and try again.";
      }
    });
    panel.appendChild(codeBtn);

    var backBtn = document.createElement("button");
    backBtn.textContent = "Go back";
    backBtn.style.cssText = "display:block;width:100%;font-size:22px;font-weight:700;padding:16px;background:#FFFFFF;color:#212121;border:3px solid #212121;border-radius:14px;cursor:pointer;";
    backBtn.addEventListener("click", closeOverlay);
    panel.appendChild(backBtn);

    overlay.appendChild(panel);
    document.body.appendChild(overlay);
    h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  }

  function tileIndex(tile) {
    var tiles = Array.prototype.slice.call(document.querySelectorAll("button.tile"));
    return tiles.indexOf(tile);
  }

  // Lock in the capture phase, before the app sees the tap.
  document.addEventListener("click", function (event) {
    if (isPaid()) return;
    var tile = event.target && event.target.closest ? event.target.closest("button.tile") : null;
    if (!tile) return;
    var idx = tileIndex(tile);
    if (LOCKED_TILE_INDEXES.indexOf(idx) !== -1) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      showUnlock();
    }
  }, true);

  function refreshHome() {
    var note = document.querySelector(".free-note");
    if (note) {
      var wanted = isPaid() ? FREE_NOTE_PAID : FREE_NOTE_LOCKED;
      if (note.textContent !== wanted) note.textContent = wanted;
    }
    if (!isPaid()) {
      var tiles = document.querySelectorAll("button.tile");
      LOCKED_TILE_INDEXES.forEach(function (idx) {
        var tile = tiles[idx];
        if (tile && !tile.querySelector(".paywall-lock-label")) {
          var label = document.createElement("span");
          label.className = "paywall-lock-label";
          label.textContent = "Locked";
          label.style.cssText = "display:block;font-size:17px;font-weight:700;color:#5B2A86;margin-top:6px;";
          tile.appendChild(label);
        }
      });
    }
  }

  var observer = new MutationObserver(function () { refreshHome(); });
  function start() {
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
      refreshHome();
    } else {
      setTimeout(start, 100);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
