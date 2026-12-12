/* Giveaway countdown pages (/giveaway1, /giveaway2, ...). Shared by every giveaway page.
   The gift card code is never in this file or the page: it only ever comes from card.json
   next to the page, which must not be pushed before the reveal time (the repo is public). */
(function(){
  // 10:00 AM Pacific (PST, UTC-8) on Sunday, December 13, 2026
  var REVEAL = Date.UTC(2026, 11, 13, 18, 0, 0);
  var $ = function(id){ return document.getElementById(id); };
  var m = location.pathname.match(/giveaway(\d+)/i);
  var n = m ? m[1] : '';
  if(n){ document.title = 'Giveaway #' + n + ' | Caiden Lee'; $('eyebrow').textContent = 'GIVEAWAY #' + n; }

  // Use the server's clock when we can, so a wrong phone clock does not skew the timer
  var skew = 0;
  try{
    fetch(location.pathname, {method:'HEAD', cache:'no-store'}).then(function(r){
      var d = Date.parse(r.headers.get('Date') || '');
      if(!isNaN(d)) skew = d - Date.now();
    }).catch(function(){});
  }catch(e){}
  var now = function(){ return Date.now() + skew; };

  // The reveal moment in the visitor's own time zone (hidden for visitors on Pacific time)
  try{
    var at = new Date(REVEAL);
    if(at.getTimezoneOffset() !== 480){
      var t = at.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'});
      var sameDay = at.getFullYear() === 2026 && at.getMonth() === 11 && at.getDate() === 13;
      var day = sameDay ? '' : at.toLocaleDateString([], {weekday:'long'}) + ' ';
      $('local').textContent = 'That is ' + day + t + ' your time';
      $('local').hidden = false;
    }
  }catch(e){}

  var pad = function(x){ return (x < 10 ? '0' : '') + x; };
  var timer = null, polling = null, done = false;

  function tick(){
    if(polling || done) return;
    var left = Math.max(0, Math.ceil((REVEAL - now()) / 1000));
    var hours = Math.floor(left / 3600);
    var four = hours > 99;                       // more than 99 hours: add a DAYS box in front
    $('clock').classList.toggle('four', four);
    $('ud').hidden = !four;
    if(four){ $('dd').textContent = pad(Math.floor(hours / 24)); hours = hours % 24; }
    $('hh').textContent = pad(hours);
    $('mm').textContent = pad(Math.floor(left % 3600 / 60));
    $('ss').textContent = pad(left % 60);
    if(left <= 0){ clearInterval(timer); timer = null; unlock(); }
  }

  function unlock(){
    if(polling || done) return;
    $('clock').hidden = true;
    $('solotxt').textContent = 'UNLOCKING';
    $('solotxt').classList.remove('gold');
    $('solo').hidden = false;
    $('line').textContent = 'The code shows up here in a moment. No need to refresh.';
    $('local').hidden = true;
    var tryLoad = function(){
      fetch('card.json?t=' + Date.now(), {cache:'no-store'})
        .then(function(r){ if(!r.ok) throw 0; return r.json(); })
        .then(function(c){ if(!c || !c.code) throw 0; clearInterval(polling); show(c); })
        .catch(function(){});
    };
    tryLoad(); polling = setInterval(tryLoad, 5000);
  }

  var code = '';
  function show(c){
    done = true;
    code = String(c.code);
    var box = $('solo'), txt = $('solotxt');
    txt.textContent = code; txt.classList.add('gold');
    box.classList.add('code'); box.setAttribute('role', 'button'); box.tabIndex = 0;
    box.setAttribute('aria-label', 'Copy the gift card code');
    box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop');
    $('copy').hidden = false;
    $('line').textContent = 'Use it at thecubicle.com';
    fit();
  }

  // the code as large as fits on one line
  function fit(){
    var txt = $('solotxt'), box = $('solo');
    if(!done) return;
    txt.style.fontSize = '';
    var size = parseFloat(getComputedStyle(txt).fontSize);
    var room = box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) * 2;
    var w = txt.scrollWidth;
    if(w > room){ txt.style.fontSize = Math.max(14, Math.floor(size * room / w)) + 'px'; }
  }
  window.addEventListener('resize', fit);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  function copy(){
    if(!code) return;
    var btn = $('copy');
    var finish = function(ok){
      btn.textContent = ok ? 'COPIED' : 'PRESS AND HOLD THE CODE';
      clearTimeout(btn._t); btn._t = setTimeout(function(){ btn.textContent = 'TAP TO COPY'; }, 2000);
    };
    var fallback = function(){
      var t = document.createElement('textarea'); t.value = code; t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
      document.body.appendChild(t); t.select(); t.setSelectionRange(0, code.length);
      var ok = false; try{ ok = document.execCommand('copy'); }catch(e){}
      t.remove(); finish(ok);
    };
    if(navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(code).then(function(){ finish(true); }, fallback);
    else fallback();
  }
  $('copy').addEventListener('click', copy);
  $('solo').addEventListener('click', function(){ if(done) copy(); });
  $('solo').addEventListener('keydown', function(e){ if(done && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); copy(); } });

  timer = setInterval(tick, 250); tick();
  // phones pause timers in background tabs; catch up as soon as the page is visible again
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && !done) tick(); });
})();
