(function(){
  'use strict';
  var API = 'https://lfxwykvkuydgeivsyrfk.supabase.co/rest/v1/rpc';
  var KEY = 'sb_publishable__Fqdjt2J7saws84gzER7Uw_WJ2F4pnH';
  var T_KEY = 'daragat.teacher', S_KEY = 'daragat.student';
  var app = document.getElementById('app');
  var state = { t: localStorage.getItem(T_KEY) || '', s: localStorage.getItem(S_KEY) || '', tab: 'students', exam: null, data: null };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function eg(n){ return String(n); }
  function toast(msg){
    var el = document.getElementById('toast'); el.firstChild.textContent = msg; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(function(){ el.classList.remove('show'); }, 2600);
  }
  function rpc(fn, body){
    return fetch(API + '/' + fn, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': KEY, 'Authorization': 'Bearer ' + KEY },
      body: JSON.stringify(body || {})
    }).then(function(r){
      if (!r.ok) return r.text().then(function(t){ throw new Error('السيرفر رد ' + r.status + ' ' + t.slice(0,140)); });
      return r.json();
    });
  }
  function waPhone(p){ var s = String(p||'').replace(/\D/g,''); if (s.indexOf('20') === 0) return '0' + s.slice(2); return s; }
  function waLink(phone, text){
    return 'https://wa.me/' + String(phone).replace(/\D/g,'') + '?text=' + encodeURIComponent(text);
  }
  function msgFor(name, exam, mark, max){
    return 'درجة ' + name + ' في ' + exam + ': ' + mark + ' من ' + max + '\n— مستر يوسف';
  }
  function go(hash){ location.hash = hash; }
  function head(){
    var onTeacher = (location.hash || '').indexOf('/teacher') === 0;
    return '<header class="top"><div class="logo">د</div><div><div class="brand-name">درجات</div>' +
      '<div class="brand-sub">متابعة درجات الطلاب</div></div><div class="spacer"></div>' +
      (!onTeacher && state.s ? '<button class="btn quiet small" data-act="s-out">خروج</button>' : '') +
      (onTeacher && state.t ? '<button class="btn quiet small" data-act="t-out">خروج المستر</button>' : '') +
      '</header>';
  }
  function foot(){
    return '<div class="foot">درجاتك وبياناتك بتظهرلك انت والمستر بس.<br>' +
      '<a href="#/teacher">دخول المستر</a> · <a href="#/">دخول الطالب</a> · <a href="privacy.html">الخصوصية</a></div>';
  }

  /* ---------- student ---------- */
  function viewStudentLogin(mode, msg){
    var reg = mode === 'reg';
    return head() +
      '<div class="card">' +
      '<h1>' + (reg ? 'تسجيل طالب جديد' : 'ادخل بحسابك') + '</h1>' +
      '<p class="sub">' + (reg ? 'اكتب اسمك الرباعي ورقمك ورقم ولي الأمر، والمستر هيفعّل حسابك.' : 'اكتب رقم موبايلك وكود الدخول اللي اخترته وقت التسجيل.') + '</p>' +
      (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '<form id="sf" data-mode="' + (reg ? 'reg' : 'login') + '">' +
      (reg ? '<label class="field"><span>الاسم الرباعي</span><input type="text" name="name" placeholder="مثال: محمد أحمد علي حسن" autocomplete="name" required></label>' : '') +
      '<label class="field"><span>رقم موبايل الطالب</span><input type="tel" name="phone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" autocomplete="tel" required></label>' +
      (reg ? '<label class="field"><span>رقم موبايل ولي الأمر</span><input type="tel" name="guardian" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" required></label>' : '') +
      '<label class="field"><span>' + (reg ? 'اختار كود دخول (٤ أرقام)' : 'كود الدخول') + '</span>' +
      '<input type="password" name="pin" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="••••" dir="ltr" required></label>' +
      '<button class="btn" type="submit">' + (reg ? 'سجّل' : 'ادخل') + '</button>' +
      (reg ? '<p class="fine">لما تضغط «سجّل» انت موافق إن ولي أمرك يستقبل درجة كل امتحان على واتساب من «درجات — مستر يوسف»، وإن رقمك ورقمه يتسجلوا عند المستر لحفظ درجاتك والإشعار بس.</p>' : '') +
      '</form>' +
      (!reg ? '<p class="fine">نسيت الكود؟ كلّم المستر وهو يظبطلك كود جديد.</p>' : '') +
      '<div class="sep"></div>' +
      '<button class="linkbtn" data-act="' + (reg ? 'to-login' : 'to-reg') + '">' + (reg ? 'عندي حساب — ادخل' : 'أول مرة؟ سجّل بياناتك') + '</button>' +
      '</div>' + foot();
  }
  function viewStudentPending(name, status){
    var rejected = status === 'rejected';
    return head() + '<div class="card center">' +
      '<h1>' + (rejected ? 'طلبك مرفوض' : 'طلبك وصل') + '</h1>' +
      '<p class="sub">' + (rejected ? 'كلّم المستر لو فيه حاجة غلط في بياناتك.' : 'أول ما المستر يفعّل حسابك، هتقدر تشوف درجاتك. جرّب تدخل تاني بعد شوية.') + '</p>' +
      '<p><b>' + esc(name || '') + '</b></p>' +
      '<button class="btn quiet" data-act="s-out">رجوع</button></div>' + foot();
  }
  function viewStudentHome(d){
    var marks = d.marks || [];
    var rows = marks.length ? marks.map(function(m){
      var pct = m.max ? Math.round((m.mark / m.max) * 100) : null;
      return '<div class="item"><div class="row"><div class="grow"><div class="name">' + esc(m.exam) + '</div>' +
        '<div class="meta">' + (m.date ? esc(m.date) : '') + (m.note ? ' · ' + esc(m.note) : '') + '</div>' +
        (pct != null ? '<div class="meta" dir="ltr" style="text-align:right">' + pct + '%</div>' : '') + '</div>' +
        '<div class="score" dir="ltr">' + esc(m.mark) + ' <small>/ ' + esc(m.max) + '</small></div></div>' +
        '</div>';
    }).join('') : '<div class="empty">لسه مفيش درجات متسجلة. أول امتحان هيظهر هنا أول ما المستر يدخله.</div>';
    return head() + '<div class="card">' +
      '<h1>' + esc(d.name) + '</h1>' +
      '<p class="sub">' + (marks.length ? eg(marks.length) + ' امتحان متسجل' : 'حسابك شغال') + '</p>' +
      (d.average != null ? '<div class="badge-avg"><span>متوسطك</span><span class="big" dir="ltr">' + d.average + '%</span></div>' : '') +
      '<div class="list">' + rows + '</div>' +
      '</div>' + foot();
  }

  /* ---------- teacher ---------- */
  function viewTeacherLogin(msg, claimMode){
    return head() + '<div class="card">' +
      '<h1>' + (claimMode ? 'أول مرة — تثبيت حساب المستر' : 'دخول المستر') + '</h1>' +
      '<p class="sub">' + (claimMode ? 'اكتب رقم موبايلك واختار كود من ٤ أرقام. الكود ده هيفتحلك صفحة الدرجات من أي جهاز.' : 'اكتب رقمك والكود اللي اخترته.') + '</p>' +
      (msg ? '<div class="err">' + esc(msg) + '</div>' : '') +
      '<form id="tf" data-mode="' + (claimMode ? 'claim' : 'login') + '">' +
      '<label class="field"><span>رقم موبايل المستر</span><input type="tel" name="phone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx" required></label>' +
      '<label class="field"><span>' + (claimMode ? 'اختار كود (٤ أرقام)' : 'الكود') + '</span>' +
      '<input type="password" name="pin" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" placeholder="••••" dir="ltr" required></label>' +
      '<button class="btn" type="submit">' + (claimMode ? 'ثبّت الحساب' : 'ادخل') + '</button></form>' +
      '<div class="sep"></div>' +
      '<button class="linkbtn" data-act="' + (claimMode ? 't-login' : 't-claim') + '">' + (claimMode ? 'الحساب متظبط قبل كده — دخول' : 'أول مرة على الجهاز ده؟') + '</button>' +
      '</div>' + foot();
  }
  function viewTeacher(){
    var d = state.data;
    if (!d || !d.students) return head() + '<div class="card"><div class="empty">بتحميل…</div></div>';
    var tabs = [['students','الطلاب'],['exams','الامتحانات'],['marks','الدرجات'],['log','السجل']];
    var body = '';
    if (state.tab === 'students') {
      var pending = d.students.filter(function(s){ return s.status === 'pending'; });
      var rest = d.students.filter(function(s){ return s.status !== 'pending'; });
      function card(s){
        var pill = s.status === 'approved' ? '<span class="pill ok">مفعّل</span>' :
                   s.status === 'pending' ? '<span class="pill warn">مستني موافقة</span>' : '<span class="pill err">مرفوض</span>';
        return '<div class="item"><div class="row wrap"><div class="grow"><div class="name">' + esc(s.name) + ' ' + pill + '</div>' +
          '<div class="meta">طالب: ' + esc(waPhone(s.phone)) + ' · ولي الأمر: ' + esc(waPhone(s.guardian)) + '</div>' +
          '<div class="meta" style="direction:rtl;text-align:right">' + eg(s.count) + ' درجة متسجلة</div></div></div>' +
          '<div class="row wrap" style="margin-top:8px">' +
          (s.status !== 'approved' ? '<button class="btn small" data-act="approve" data-id="' + s.id + '">موافقة</button>' : '') +
          (s.status !== 'rejected' ? '<button class="btn small quiet" data-act="reject" data-id="' + s.id + '">رفض</button>' : '') +
          '<button class="btn small quiet" data-act="reset-pin" data-id="' + s.id + '">كود جديد</button>' +
          '<button class="btn small danger" data-act="del-student" data-id="' + s.id + '">حذف</button>' +
          '</div></div>';
      }
      body = '<div class="card"><h2>طلبات جديدة (' + eg(pending.length) + ')</h2>' +
        (pending.length ? '<div class="list">' + pending.map(card).join('') + '</div>' : '<div class="empty">مفيش طلبات جديدة.</div>') +
        '</div><div class="card"><h2>الطلاب (' + eg(rest.length) + ')</h2>' +
        (rest.length ? '<div class="list">' + rest.map(card).join('') + '</div>' : '<div class="empty">لسه مفيش طلاب مسجلين.</div>') + '</div>';
    }
    if (state.tab === 'exams') {
      body = '<div class="card"><h2>امتحان جديد</h2><form id="ef">' +
        '<label class="field"><span>اسم الامتحان</span><input type="text" name="title" placeholder="مثال: امتحان النحو — الوحدة التانية" required></label>' +
        '<div class="row"><label class="field grow"><span>التاريخ</span><input type="date" name="date"></label>' +
        '<label class="field grow"><span>الدرجة النهائية</span><input type="number" name="max" value="20" min="1" max="1000" step="0.5" required></label></div>' +
        '<button class="btn" type="submit">أضف الامتحان</button></form></div>' +
        '<div class="card"><h2>الامتحانات (' + eg(d.exams.length) + ')</h2>' +
        (d.exams.length ? '<div class="list">' + d.exams.map(function(e){
          return '<div class="item"><div class="row"><div class="grow"><div class="name">' + esc(e.title) + '</div>' +
            '<div class="meta" style="direction:rtl;text-align:right">' + (e.date ? esc(e.date) + ' · ' : '') + 'من ' + esc(e.max) + ' · ' + eg(e.count) + ' درجة</div></div>' +
            '<button class="btn small" data-act="open-exam" data-id="' + e.id + '">الدرجات</button>' +
            '<button class="btn small danger" data-act="del-exam" data-id="' + e.id + '">حذف</button></div></div>';
        }).join('') + '</div>' : '<div class="empty">مفيش امتحانات. أضف أول امتحان من فوق.</div>') + '</div>';
    }
    if (state.tab === 'marks') {
      if (!state.exam) {
        body = '<div class="card"><h2>اختار الامتحان</h2>' +
          (d.exams.length ? '<div class="list">' + d.exams.map(function(e){
            return '<button class="item" style="text-align:right;width:100%;cursor:pointer" data-act="open-exam" data-id="' + e.id + '">' +
              '<div class="name">' + esc(e.title) + '</div><div class="meta" style="direction:rtl;text-align:right">' +
              (e.date ? esc(e.date) + ' · ' : '') + 'من ' + esc(e.max) + '</div></button>';
          }).join('') + '</div>' : '<div class="empty">أضف امتحان الأول من تبويب الامتحانات.</div>') + '</div>';
      } else {
        body = '<div class="card" id="marks-card"><div class="row"><div class="grow"><h2 style="margin:0">' + esc(state.exam.title) + '</h2>' +
          '<div class="meta" style="direction:rtl;text-align:right">من ' + esc(state.exam.max) + '</div></div>' +
          '<button class="btn small quiet" data-act="close-exam">تغيير</button></div>' +
          '<p class="fine">اكتب الدرجة واضغط حفظ. الدرجة بتتحفظ على طول، ولو الإرسال التلقائي متظبط بتوصل لولي الأمر على واتساب، وإلا فيه زرار يبعتها في ثانية.</p>' +
          '<div id="roster"><div class="empty">بتحميل…</div></div></div>';
      }
    }
    if (state.tab === 'log') {
      var log = d.log || [];
      body = '<div class="card"><h2>سجل الرسائل</h2>' +
        '<p class="sub">' + (d.wa && d.wa.enabled ? 'الإرسال التلقائي شغال.' : 'الإرسال التلقائي مش متظبط لسه — الرسائل بتتسجل هنا وبتتبعت من زرار واتساب.') + '</p>' +
        (log.length ? '<div class="list">' + log.map(function(n){
          var pill = n.status === 'sent' ? '<span class="pill ok">اتبعتت</span>' :
            n.status === 'not_configured' ? '<span class="pill warn">مستنية إعداد</span>' :
            n.status === 'failed' ? '<span class="pill err">فشلت</span>' : '<span class="pill">في الطابور</span>';
          return '<div class="item"><div class="row"><div class="grow"><div class="name">' + esc(n.body) + ' ' + pill + '</div>' +
            '<div class="meta">' + esc(waPhone(n.to)) + '</div></div></div></div>';
        }).join('') + '</div>' : '<div class="empty">مفيش رسائل لسه.</div>') + '</div>';
    }
    return head() + '<div class="tabs" role="tablist">' + tabs.map(function(t){
      return '<button role="tab" aria-selected="' + (state.tab === t[0]) + '" data-act="tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>' + body + foot();
  }

  function render(){
    var h = (location.hash || '#/').replace(/^#/, '');
    if (h.indexOf('/teacher') === 0) {
      if (!state.t) return void (app.innerHTML = viewTeacherLogin());
      if (!state.data || !state.data.students) {
        state.data = null;
        app.innerHTML = viewTeacher();
        if (!render._tl) { render._tl = true; loadTeacher().then(function(){ render._tl = false; }, function(){ render._tl = false; }); }
        return;
      }
      return void (app.innerHTML = viewTeacher());
    }
    if (!state.s) { state.data = null; return void (app.innerHTML = viewStudentLogin('login')); }
    if (state.data && state.data.student) return void (app.innerHTML = viewStudentHome(state.data.student));
    state.data = null;
    app.innerHTML = head() + '<div class="card"><div class="empty">بتحميل…</div></div>';
    if (!render._sl) { render._sl = true; loadStudent().then(function(){ render._sl = false; }, function(){ render._sl = false; }); }
  }

  function loadTeacher(){
    return rpc('g_teacher_overview', { p_token: state.t }).then(function(d){
      if (!d.ok) { state.t = ''; localStorage.removeItem(T_KEY); render(); return; }
      state.data = d;
      if (state.tab === 'marks' && state.exam) {
        var ex = d.exams.filter(function(e){ return String(e.id) === String(state.exam.id); })[0];
        if (ex) state.exam = ex;
        loadRoster();
      }
      render();
    }).catch(function(e){ toast('مشكلة في التحميل'); });
  }
  function loadRoster(){
    return rpc('g_teacher_marks', { p_token: state.t, p_exam_id: state.exam.id }).then(function(d){
      var box = document.getElementById('roster');
      if (!box) return;
      if (!d.ok) { box.innerHTML = '<div class="err">مش قادر أجيب الطلاب</div>'; return; }
      if (!d.rows.length) { box.innerHTML = '<div class="empty">مفيش طلاب مفعّلين. فعّل الطلاب من تبويب الطلاب الأول.</div>'; return; }
      var byId = {};
      (state.data.students || []).forEach(function(s){ byId[s.id] = s; });
      box.innerHTML = d.rows.map(function(r){
        var saved = r.mark != null;
        var text = msgFor(r.name, state.exam.title, r.mark != null ? r.mark : '', state.exam.max);
        return '<div class="mark-row" data-sid="' + r.id + '" data-name="' + esc(r.name) + '">' +
          '<div class="grow"><div class="name">' + esc(r.name) + '</div>' +
          '<div class="row" style="margin-top:6px"><input type="number" class="mark-in" min="0" max="' + state.exam.max + '" step="0.5" value="' + (saved ? esc(r.mark) : '') + '" placeholder="—" style="width:82px;text-align:center">' +
          '<input type="text" class="note-in" placeholder="ملاحظة (اختياري)" value="' + (r.note ? esc(r.note) : '') + '"></div>' +
          '<div class="row wrap" style="margin-top:8px">' +
          '<button class="btn small" data-act="save-mark" data-sid="' + r.id + '">حفظ</button>' +
          (saved && byId[r.id] ? '<a class="btn small wa" target="_blank" rel="noopener" href="' +
            waLink(byId[r.id].guardian, msgFor(r.name, state.exam.title, r.mark, state.exam.max)) +
            '" data-wa="' + esc(r.name) + '" data-mark="' + esc(r.mark) + '">ابعتها واتساب</a>' : '') +
          '<span class="st"></span></div></div></div>';
      }).join('');
    });
  }
  function loadStudent(){
    return rpc('g_me', { p_token: state.s }).then(function(d){
      if (!d.ok) { state.s = ''; localStorage.removeItem(S_KEY); render(); return; }
      state.data = { student: d };
      render();
    }).catch(function(){ render(); });
  }

  /* ---------- events ---------- */
  document.addEventListener('submit', function(ev){
    var f = ev.target;
    if (f.id === 'sf') {
      ev.preventDefault();
      var fd = new FormData(f), btn = f.querySelector('button[type=submit]');
      btn.disabled = true;
      var mode = f.getAttribute('data-mode');
      if (mode === 'reg') {
        rpc('g_register', { p_name: fd.get('name'), p_phone: fd.get('phone'), p_guardian: fd.get('guardian'), p_pin: fd.get('pin') })
          .then(function(d){
            btn.disabled = false;
            if (!d.ok) return void (app.innerHTML = viewStudentLogin('reg', d.error));
            app.innerHTML = viewStudentPending(fd.get('name'), 'pending');
          }).catch(function(e){ btn.disabled = false; toast(e.message); });
      } else {
        rpc('g_login', { p_phone: fd.get('phone'), p_pin: fd.get('pin') }).then(function(d){
          btn.disabled = false;
          if (!d.ok) return void (app.innerHTML = viewStudentLogin('login', d.error));
          if (d.status === 'pending') return void (app.innerHTML = viewStudentPending(d.name, 'pending'));
          state.s = d.token; localStorage.setItem(S_KEY, d.token); state.data = null;
          loadStudent();
        }).catch(function(e){ btn.disabled = false; toast(e.message); });
      }
    }
    if (f.id === 'tf') {
      ev.preventDefault();
      var fd2 = new FormData(f), b2 = f.querySelector('button[type=submit]');
      b2.disabled = true;
      var m = f.getAttribute('data-mode');
      var call = m === 'claim' ? rpc('g_teacher_claim', { p_phone: fd2.get('phone'), p_pin: fd2.get('pin') })
                               : rpc('g_teacher_login', { p_phone: fd2.get('phone'), p_pin: fd2.get('pin') });
      call.then(function(d){
        b2.disabled = false;
        if (!d.ok) return void (app.innerHTML = viewTeacherLogin(d.error, m === 'claim'));
        state.t = d.token; localStorage.setItem(T_KEY, d.token); state.data = null; state.tab = 'students';
        loadTeacher();
      }).catch(function(e){ b2.disabled = false; toast(e.message); });
    }
    if (f.id === 'ef') {
      ev.preventDefault();
      var fd3 = new FormData(f), b3 = f.querySelector('button[type=submit]');
      b3.disabled = true;
      rpc('g_teacher_exam', { p_token: state.t, p_action: 'create', p_id: null,
        p_title: fd3.get('title'), p_date: fd3.get('date') || null, p_max: Number(fd3.get('max')) })
        .then(function(d){
          b3.disabled = false;
          if (!d.ok) return toast(d.error || 'مشكلة');
          toast('الامتحان اتضاف'); loadTeacher();
        }).catch(function(e){ b3.disabled = false; toast(e.message); });
    }
  });

  document.addEventListener('click', function(ev){
    var el = ev.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act'), id = el.getAttribute('data-id');
    if (act === 's-out') { state.s = ''; state.data = null; localStorage.removeItem(S_KEY); go('#/'); render(); return; }
    if (act === 't-out') { state.t = ''; state.data = null; localStorage.removeItem(T_KEY); render(); return; }
    if (act === 'to-reg') { app.innerHTML = viewStudentLogin('reg'); return; }
    if (act === 'to-login') { app.innerHTML = viewStudentLogin('login'); return; }
    if (act === 't-claim') { app.innerHTML = viewTeacherLogin('', true); return; }
    if (act === 't-login') { app.innerHTML = viewTeacherLogin('', false); return; }
    if (act === 'tab') { state.tab = el.getAttribute('data-tab'); if (state.tab !== 'marks') state.exam = null; render(); if (state.tab === 'marks' && state.exam) loadRoster(); return; }
    if (act === 'open-exam') {
      state.exam = (state.data.exams || []).filter(function(e){ return String(e.id) === String(id); })[0] || null;
      state.tab = 'marks'; render(); if (state.exam) loadRoster(); return;
    }
    if (act === 'close-exam') { state.exam = null; render(); return; }
    if (act === 'approve' || act === 'reject' || act === 'del-student') {
      if (act === 'del-student' && !confirm('تحذف الطالب ده وكل درجاته؟')) return;
      el.disabled = true;
      rpc('g_teacher_student', { p_token: state.t, p_id: Number(id), p_action: act === 'approve' ? 'approve' : act === 'reject' ? 'reject' : 'delete' })
        .then(function(d){ if (!d.ok) toast(d.error || 'مشكلة'); loadTeacher(); })
        .catch(function(e){ el.disabled = false; toast(e.message); });
      return;
    }
    if (act === 'reset-pin') {
      var code = window.prompt('اكتب كود جديد من ٤ أرقام للطالب ده:');
      if (code === null) return;
      code = String(code).trim();
      if (!/^[0-9]{4}$/.test(code)) { toast('الكود لازم ٤ أرقام'); return; }
      rpc('g_teacher_reset_pin', { p_token: state.t, p_id: Number(id), p_pin: code })
        .then(function(d){
          if (!d.ok) return toast(d.error || 'مشكلة');
          toast('الكود اتغير — قوله للطالب');
        }).catch(function(e){ toast(e.message); });
      return;
    }
    if (act === 'del-exam') {
      if (!confirm('تحذف الامتحان ده وكل درجاته؟')) return;
      el.disabled = true;
      rpc('g_teacher_exam', { p_token: state.t, p_action: 'delete', p_id: Number(id) })
        .then(function(){ loadTeacher(); }).catch(function(e){ el.disabled = false; toast(e.message); });
      return;
    }
    if (act === 'save-mark') {
      var rowEl = el.closest('.mark-row');
      var sid = Number(el.getAttribute('data-sid'));
      var markVal = rowEl.querySelector('.mark-in').value;
      var noteVal = rowEl.querySelector('.note-in').value;
      var st = rowEl.querySelector('.st');
      if (markVal === '') { toast('اكتب الدرجة الأول'); return; }
      el.disabled = true; st.textContent = 'بيحفظ…'; st.className = 'pill st';
      rpc('g_teacher_save_mark', { p_token: state.t, p_exam_id: state.exam.id, p_student_id: sid,
        p_mark: Number(markVal), p_note: noteVal })
        .then(function(d){
          el.disabled = false;
          if (!d.ok) { st.textContent = d.error || 'مشكلة'; st.className = 'pill err st'; return; }
          if (d.notify === 'sent') { st.textContent = 'اتبعتت لولي الأمر'; st.className = 'pill ok st'; }
          else if (d.notify === 'failed') { st.textContent = 'الدرجة اتحفظت — الإرسال فشل'; st.className = 'pill err st'; }
          else { st.textContent = 'الدرجة اتحفظت — ابعتها من الزرار'; st.className = 'pill warn st'; }
          var s = (state.data.students || []).filter(function(x){ return x.id === sid; })[0];
          var name = s ? s.name : rowEl.getAttribute('data-name');
          var row = rowEl.querySelector('.row.wrap');
          if (s && !row.querySelector('[data-wa]')) {
            var a = document.createElement('a');
            a.className = 'btn small wa'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'ابعتها واتساب';
            a.setAttribute('href', waLink(s.guardian, msgFor(name, state.exam.title, markVal, state.exam.max)));
            a.setAttribute('data-wa', name); a.setAttribute('data-mark', markVal);
            row.insertBefore(a, st);
          } else if (s && row.querySelector('[data-wa]')) {
            var ex = row.querySelector('[data-wa]');
            ex.setAttribute('href', waLink(s.guardian, msgFor(name, state.exam.title, markVal, state.exam.max)));
          }
        })
        .catch(function(e){ el.disabled = false; st.textContent = 'مشكلة'; st.className = 'pill err st'; toast(e.message); });
      return;
    }
  });

  window.addEventListener('hashchange', function(){ render(); });

  // boot
  if (location.hash.indexOf('/teacher') === 0) {
    if (state.t) loadTeacher(); else render();
  } else if (state.s) {
    loadStudent();
  } else {
    render();
  }
})();
