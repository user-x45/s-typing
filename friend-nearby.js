(function(){
  var API_BASE = (window.FRIEND_API_BASE || location.origin).replace(/\/$/, "");
  var MODE_LABELS = { hiragana: "ひらがな", katakana: "カタカナ", sentence: "文章" };
  var LEVEL_LABELS = { beginner: "初級", intermediate: "中級", advanced: "上級" };
  var POLL_MS = 5000;

  var listEl = document.getElementById("friend-nearby-list");
  var refreshBtn = document.getElementById("friend-nearby-refresh-btn");
  var menuEl = document.getElementById("friend-menu");
  var startBtn = document.getElementById("start-friend-btn");
  if(!listEl || !menuEl) return;

  var timer = null;
  var loading = false;

  function isMenuVisible(){
    if(!menuEl.isConnected) return false;
    return menuEl.getClientRects().length > 0;
  }

  function renderMessage(text){
    listEl.textContent = "";
    var div = document.createElement("div");
    div.className = "friend-nearby-empty";
    div.textContent = text;
    listEl.appendChild(div);
  }

  function renderRooms(rooms){
    if(!rooms.length){
      renderMessage("近くに待機中の部屋はありません");
      return;
    }
    listEl.textContent = "";
    rooms.forEach(function(room){
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "start-btn online-btn friend-nearby-item";
      var name = document.createElement("span");
      name.className = "friend-nearby-name";
      name.textContent = room.name || "プレイヤー";
      var meta = document.createElement("span");
      meta.className = "friend-nearby-meta";
      meta.textContent = (MODE_LABELS[room.mode] || room.mode) + " / " + (LEVEL_LABELS[room.level] || room.level);
      btn.appendChild(name);
      btn.appendChild(meta);
      btn.addEventListener("click", function(){
        joinRoom(room.code);
      });
      listEl.appendChild(btn);
    });
  }

  function joinRoom(code){
    var openBtn = document.getElementById("friend-join-open-btn");
    if(openBtn) openBtn.click();
    var input = document.getElementById("friend-code-input");
    var submit = document.getElementById("friend-join-submit-btn");
    if(!input || !submit) return;
    input.value = code;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    submit.click();
  }

  function load(){
    if(loading) return;
    loading = true;
    fetch(API_BASE + "/friend-nearby", { cache: "no-store" })
      .then(function(res){
        if(!res.ok) throw new Error("failed");
        return res.json();
      })
      .then(function(data){
        renderRooms(Array.isArray(data.rooms) ? data.rooms : []);
      })
      .catch(function(){
        renderMessage("部屋を取得できませんでした");
      })
      .then(function(){
        loading = false;
      });
  }

  function stop(){
    if(timer){
      clearInterval(timer);
      timer = null;
    }
  }

  function start(){
    stop();
    renderMessage("さがしています…");
    load();
    timer = setInterval(function(){
      if(!isMenuVisible()){
        stop();
        return;
      }
      load();
    }, POLL_MS);
  }

  if(startBtn){
    startBtn.addEventListener("click", function(){
      setTimeout(start, 0);
    });
  }
  if(refreshBtn){
    refreshBtn.addEventListener("click", load);
  }
})();
