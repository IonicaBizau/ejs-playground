(function () {
  // Pinned EJS version: an unpinned CDN URL breaks the playground whenever
  // a new EJS release changes its browser build.
  var EJS_URL = "https://unpkg.com/ejs@7.0.2/ejs.min.js",
    RENDER_TIMEOUT = 2000,
    UPDATE_DELAY = 300;

  // The templates are rendered in a Web Worker, so an infinite loop in the
  // template cannot freeze the page: the worker is killed after a timeout.
  var WORKER_SOURCE =
    "importScripts(" + JSON.stringify(EJS_URL) + ");\n" +
    "onmessage = function (e) {\n" +
    "  postMessage({ started: true });\n" +
    "  try {\n" +
    "    postMessage({ error: false, result: ejs.render(e.data) });\n" +
    "  } catch (err) {\n" +
    "    postMessage({ error: true, result: err.stack || String(err) });\n" +
    "  }\n" +
    "};";
  var WORKER_URL = URL.createObjectURL(
    new Blob([WORKER_SOURCE], { type: "application/javascript" })
  );

  var $result = document.getElementById("result"),
    worker = null,
    busy = false,
    renderTimer = null,
    updateTimer = null;

  function show(result, error) {
    $result.parentNode.style.background = error ? "#c0392b" : "#2E2E2E";
    if (/html/.test(location.search) && !error) {
      $result.innerHTML = result;
    } else {
      $result.textContent = result;
    }
  }

  function done() {
    busy = false;
    clearTimeout(renderTimer);
  }

  function killWorker() {
    if (worker) {
      worker.terminate();
      worker = null;
    }
    done();
  }

  function getWorker() {
    if (worker) {
      return worker;
    }
    worker = new Worker(WORKER_URL);
    worker.onmessage = function (e) {
      // EJS is loaded and the rendering started: from now on, limit its time
      if (e.data.started) {
        return startTimer();
      }
      done();
      show(e.data.result, e.data.error);
    };
    worker.onerror = function (e) {
      e.preventDefault();
      killWorker();
      show("Failed to load EJS: " + (e.message || EJS_URL), true);
    };
    return worker;
  }

  function render(input) {
    // A previous render is still running: drop it.
    if (busy) {
      killWorker();
    }
    busy = true;
    getWorker().postMessage(input);
  }

  function startTimer() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(function () {
      killWorker();
      show(
        "Error: Rendering took longer than " + RENDER_TIMEOUT / 1000 +
          " seconds and was stopped (is there an infinite loop?).",
        true
      );
    }, RENDER_TIMEOUT);
  }

  function update() {
    clearTimeout(updateTimer);
    updateTimer = setTimeout(function () {
      render(editor.getValue());
    }, UPDATE_DELAY);
  }

  var editor = ace.edit("editor");
  editor.setTheme("ace/theme/monokai");
  editor.getSession().setMode("ace/mode/ejs");
  editor.on("change", update);
  editor.setValue(
    `OK, so have fun! :D
-------------------
<%
    var fruits = ["Apple", "Pear", "Orange", "Lemon"]
      , random = " ".repeat(198).split("").map(x => Math.random())
      ;
%>

These fruits are amazing:
<% for(var i = 0; i < fruits.length; ++i) {%>
  - <%=fruits[i]%>s<% } %>

Let's see some random numbers:

<% random.forEach((c, i) => {
%> <%=c.toFixed(2) + ((i + 1) % 10 === 0 ? "\\n": "  ") %><%});%>`,
    -1
  );
  editor.focus();
})();

function myFunction() {
  const copyText = document.getElementById("result").textContent;
  const $copy = document.getElementById("copy");

  function copied(ok) {
    $copy.textContent = ok ? "Copied to Clipboard" : "Copy Failed";
    clearTimeout(myFunction.timer);
    myFunction.timer = setTimeout(function () {
      $copy.textContent = "Copy Output";
    }, 2000);
  }

  function fallback() {
    const textArea = document.createElement("textarea");
    textArea.value = copyText;
    document.body.append(textArea);
    textArea.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {}
    textArea.remove();
    copied(ok);
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(copyText).then(function () {
      copied(true);
    }, fallback);
  } else {
    fallback();
  }
}

function FullScreen() {
  var content = document.querySelector(".row").style.display;

   if (content === "block") {
    document.querySelector(".row").style.display = "flex";
    document.getElementById("fullScreen").textContent = "Enter Full Screen";
    document.querySelector(".col-result").style.textAlign = "left"
} else {
    document.querySelector(".row").style.display = "block";
    document.getElementById("fullScreen").textContent = "Exit Full Screen";
    document.querySelector(".col-result").style.textAlign = "center";
   }
}
