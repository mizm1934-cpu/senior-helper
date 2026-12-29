/* Senior Helper voice trial
   Adds one big Talk button to the Is this a scam screen only.
   The senior taps it, reads the suspicious message out loud, and the
   words land in the message box, ready for the Check button.
   Speech recognition is built into the phone browser (free, no key).
   Where the browser cannot do it, the button explains calmly that
   typing or a photo still works. Nothing else in the app changes.
*/
(function () {
  "use strict";

  var STRINGS = {
    "en-US": {
      talk: "Tap to talk",
      listening: "Listening… tap to stop",
      unsupported: "Talking is not available on this phone yet. You can still type the message, or take a photo of it.",
      failed: "That did not work. If the phone asks, please allow the microphone, then try again. You can also type the message or take a photo of it."
    },
    "fr-FR": {
      talk: "Touchez pour parler",
      listening: "Écoute en cours… touchez pour arrêter",
      unsupported: "La voix n'est pas encore disponible sur ce téléphone. Vous pouvez toujours écrire le message ou le prendre en photo.",
      failed: "Cela n'a pas fonctionné. Si le téléphone le demande, autorisez le microphone, puis réessayez. Vous pouvez aussi écrire le message ou le prendre en photo."
    },
    "es-ES": {
      talk: "Toque para hablar",
      listening: "Escuchando… toque para parar",
      unsupported: "Hablar aún no está disponible en este teléfono. Todavía puede escribir el mensaje o hacerle una foto.",
      failed: "Eso no funcionó. Si el teléfono lo pide, permita el micrófono y vuelva a intentarlo. También puede escribir el mensaje o hacerle una foto."
    },
    "it-IT": {
      talk: "Tocca per parlare",
      listening: "Ascolto… tocca per fermare",
      unsupported: "La voce non è ancora disponibile su questo telefono. Puoi comunque scrivere il messaggio o fotografarlo.",
      failed: "Non ha funzionato. Se il telefono lo chiede, consenti il microfono e riprova. Puoi anche scrivere il messaggio o fotografarlo."
    },
    "pl-PL": {
      talk: "Dotknij, aby mówić",
      listening: "Słucham… dotknij, aby zatrzymać",
      unsupported: "Mówienie nie jest jeszcze dostępne na tym telefonie. Nadal możesz wpisać wiadomość lub zrobić jej zdjęcie.",
      failed: "To się nie udało. Jeśli telefon zapyta, zezwól na mikrofon i spróbuj ponownie. Możesz też wpisać wiadomość lub zrobić jej zdjęcie."
    },
    "pt-PT": {
      talk: "Toque para falar",
      listening: "A ouvir… toque para parar",
      unsupported: "Falar ainda não está disponível neste telefone. Ainda pode escrever a mensagem ou fotografá-la.",
      failed: "Isso não funcionou. Se o telefone pedir, permita o microfone e tente novamente. Também pode escrever a mensagem ou fotografá-la."
    },
    "zh-CN": {
      talk: "点按说话",
      listening: "正在聆听…点按停止",
      unsupported: "此手机暂不支持语音输入。您仍可以输入消息或拍照。",
      failed: "刚才没有成功。如果手机询问，请允许使用麦克风，然后再试一次。您也可以输入消息或拍照。"
    },
    "pa-IN": {
      talk: "ਬੋਲਣ ਲਈ ਛੋਹੋ",
      listening: "ਸੁਣ ਰਿਹਾ ਹੈ… ਰੋਕਣ ਲਈ ਛੋਹੋ",
      unsupported: "ਇਸ ਫ਼ੋਨ 'ਤੇ ਬੋਲਣਾ ਅਜੇ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਤੁਸੀਂ ਫਿਰ ਵੀ ਸੁਨੇਹਾ ਲਿਖ ਸਕਦੇ ਹੋ ਜਾਂ ਇਸਦੀ ਫੋਟੋ ਲੈ ਸਕਦੇ ਹੋ।",
      failed: "ਇਹ ਕੰਮ ਨਹੀਂ ਕੀਤਾ। ਜੇ ਫ਼ੋਨ ਪੁੱਛੇ, ਤਾਂ ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਦੀ ਇਜਾਜ਼ਤ ਦਿਓ ਅਤੇ ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰੋ। ਤੁਸੀਂ ਸੁਨੇਹਾ ਲਿਖ ਵੀ ਸਕਦੇ ਹੋ ਜਾਂ ਫੋਟੋ ਲੈ ਸਕਦੇ ਹੋ।"
    }
  };

  function currentLang() {
    var stored = null;
    try { stored = window.localStorage.getItem("seniorHelperLanguage"); } catch (e) {}
    if (stored && STRINGS[stored]) return stored;
    if (stored) {
      var prefix = String(stored).slice(0, 2).toLowerCase();
      for (var code in STRINGS) {
        if (code.slice(0, 2) === prefix) return code;
      }
    }
    return "en-US";
  }

  function setReactValue(textarea, value) {
    var proto = window.HTMLTextAreaElement.prototype;
    var descriptor = Object.getOwnPropertyDescriptor(proto, "value");
    if (descriptor && descriptor.set) {
      descriptor.set.call(textarea, value);
    } else {
      textarea.value = value;
    }
    textarea.dispatchEvent(new window.Event("input", { bubbles: true }));
  }

  var recognition = null;
  var listening = false;

  function stopListening(button, status, strings) {
    listening = false;
    if (button) {
      button.textContent = strings.talk;
      button.style.background = "#5B2A86";
    }
    if (recognition) {
      try { recognition.stop(); } catch (e) {}
    }
  }

  function startListening(button, status, textarea, strings, lang) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      status.textContent = strings.unsupported;
      return;
    }
    recognition = new SR();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;

    var baseText = textarea.value ? textarea.value.replace(/\s+$/, "") + " " : "";

    recognition.onresult = function (event) {
      var finalText = "";
      var interimText = "";
      for (var i = event.resultIndex; i < event.results.length; i++) {
        var piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += piece;
        else interimText += piece;
      }
      if (finalText) {
        baseText = baseText + finalText.replace(/^\s+/, "") + " ";
        setReactValue(textarea, baseText.replace(/\s+$/, " "));
        status.textContent = "";
      } else if (interimText) {
        status.textContent = interimText;
      }
    };
    recognition.onerror = function () {
      stopListening(button, status, strings);
      status.textContent = strings.failed;
    };
    recognition.onend = function () {
      listening = false;
      button.textContent = strings.talk;
      button.style.background = "#5B2A86";
      setReactValue(textarea, textarea.value.replace(/\s+$/, ""));
    };

    try {
      recognition.start();
      listening = true;
      button.textContent = strings.listening;
      button.style.background = "#B3261E";
      status.textContent = "";
    } catch (e) {
      status.textContent = strings.failed;
    }
  }

  function ensureButton() {
    var textarea = document.querySelector('[data-testid="input-scam-message"]');
    if (!textarea) {
      if (listening && recognition) {
        try { recognition.stop(); } catch (e) {}
        listening = false;
      }
      return;
    }
    if (document.getElementById("seniorHelperTalkButton")) return;

    var lang = currentLang();
    var strings = STRINGS[lang];

    var wrap = document.createElement("div");
    wrap.id = "seniorHelperTalkWrap";

    var button = document.createElement("button");
    button.id = "seniorHelperTalkButton";
    button.type = "button";
    button.textContent = strings.talk;
    button.style.cssText =
      "display:block;width:100%;margin-top:14px;padding:20px 16px;" +
      "background:#5B2A86;color:#FFFFFF;border:none;border-radius:14px;" +
      "font-size:24px;font-weight:700;line-height:1.25;cursor:pointer;" +
      "min-height:72px;";

    var status = document.createElement("p");
    status.id = "seniorHelperTalkStatus";
    status.setAttribute("aria-live", "polite");
    status.style.cssText =
      "margin:10px 2px 0;font-size:20px;line-height:1.4;color:#212121;min-height:28px;";

    button.addEventListener("click", function () {
      if (listening) {
        stopListening(button, status, strings);
      } else {
        startListening(button, status, textarea, strings, lang);
      }
    });

    wrap.appendChild(button);
    wrap.appendChild(status);
    textarea.parentNode.insertBefore(wrap, textarea.nextSibling);
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.setTimeout(function () {
      scheduled = false;
      ensureButton();
    }, 60);
  }

  var observer = new MutationObserver(schedule);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ensureButton);
  } else {
    ensureButton();
  }
})();
