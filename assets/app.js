/* CitedCheck — landing behaviour
 * Email capture: set window.CITEDCHECK.formAction + entries after creating the form.
 * Until then the page stays in demo mode and says so, instead of silently dropping leads.
 */
window.CITEDCHECK = window.CITEDCHECK || {
  // Live intake: Google Form "CitedCheck — Free AI visibility check" (owned by the site inbox)
  formAction: "https://docs.google.com/forms/d/e/1FAIpQLSd0sGZ-8zznFdG7e2N2GE0ZbE8JIKgVCEF_IQ0RMrkGkaUX9Q/formResponse",
  entries: { brand: "entry.448997351", domain: "entry.787480988", email: "entry.147628358", category: "entry.326458770", note: "entry.936452239" },
  fbzx: "3690286968188139929", // Google Form response token (hidden field in the published form)
  fallbackEmail: "",           // optional: opens the visitor's mail client
  demo: false
};

(function () {
  'use strict';
  var cfg = window.CITEDCHECK;
  var form = document.getElementById('check-form');
  if (!form) { return; }

  var els = {
    brand: document.getElementById('brand'),
    domain: document.getElementById('domain'),
    email: document.getElementById('email'),
    category: document.getElementById('category')
  };
  var done = document.getElementById('form-done');
  var btn = document.getElementById('submit-btn');

  function err(field, msg) {
    field.setAttribute('aria-invalid', 'true');
    var p = field.parentNode.querySelector('.err');
    if (!p) { p = document.createElement('p'); p.className = 'err'; field.parentNode.appendChild(p); }
    p.textContent = msg;
  }

  function clearErrs() {
    Array.prototype.forEach.call(form.querySelectorAll('.err'), function (p) { p.remove(); });
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (el) {
      el.removeAttribute('aria-invalid');
    });
  }

  function cleanDomain(raw) {
    var s = String(raw || '').trim().toLowerCase();
    s = s.replace(/^https?:\/\//, '').replace(/^www\./, '');
    s = s.split('/')[0].split('?')[0].split('#')[0];
    return s;
  }

  function validEmail(s) {
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(s || '').trim());
  }

  function show(kind, html) {
    done.className = 'form-done on';
    done.style.background = kind === 'warn' ? 'rgba(255,180,60,.10)' : 'rgba(214,255,63,.10)';
    done.style.borderColor = warnBorder(kind);
    done.innerHTML = html;
    done.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function warnBorder(kind) {
    return kind === 'warn' ? 'rgba(255,180,60,.45)' : 'rgba(214,255,63,.4)';
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clearErrs();

    var brand = els.brand.value.trim();
    var domain = cleanDomain(els.domain.value);
    var email = els.email.value.trim();
    var category = (els.category.options[els.category.selectedIndex]
      ? els.category.options[els.category.selectedIndex].text
      : els.category.value).trim();
    var ok = true;

    if (!brand) { err(els.brand, 'Add the brand name you want checked.'); ok = false; }
    if (!domain || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
      err(els.domain, 'Enter a domain like northwind-crm.com.'); ok = false;
    }
    if (!validEmail(email)) { err(els.email, 'Enter the email the report should go to.'); ok = false; }
    if (!ok) { return; }

    var payload = { brand: brand, domain: domain, email: email, category: category };

    // 1) real endpoint — native form POST into a hidden iframe (no CORS, same as a real submit)
    if (cfg.formAction && cfg.entries && cfg.entries.email) {
      btn.disabled = true;
      btn.textContent = 'Sending…';
      postToForm(payload);
      window.setTimeout(succeed, 900);
      return;
    }

    // 2) mail client fallback
    if (cfg.fallbackEmail) {
      var subject = encodeURIComponent('Free AI visibility check — ' + brand);
      var text = encodeURIComponent('Brand: ' + brand + '\nDomain: ' + domain + '\nEmail: ' + email
        + '\nCategory: ' + category + '\n\nPlease send my free 5-prompt AI visibility check.');
      window.location.href = 'mailto:' + cfg.fallbackEmail + '?subject=' + subject + '&body=' + text;
      show('ok', '<b>Almost there.</b> Send the email that just opened and the check is queued.');
      return;
    }

    // 3) demo mode (local preview only)
    try {
      var q = JSON.parse(localStorage.getItem('citedcheck.queue') || '[]');
      q.push({ brand: brand, domain: domain, email: email, category: category, at: new Date().toISOString() });
      localStorage.setItem('citedcheck.queue', JSON.stringify(q));
    } catch (e) { /* ignore */ }
    show('warn', '<b>Demo mode.</b> This is a local preview, so the request was kept in this browser only. '
      + 'Connect the form endpoint before sending traffic: the details are ready to copy.');
  });

  function postToForm(payload) {
    var frameName = 'cc-sink';
    var frame = document.getElementById(frameName);
    if (!frame) {
      frame = document.createElement('iframe');
      frame.name = frameName;
      frame.id = frameName;
      frame.setAttribute('title', 'form submission');
      frame.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
      document.body.appendChild(frame);
    }
    var fields = {};
    Object.keys(cfg.entries).forEach(function (k) {
      if (cfg.entries[k] && payload[k] != null) { fields[cfg.entries[k]] = payload[k]; }
    });
    if (cfg.fbzx) {
      fields.fvv = '1';
      fields.pageHistory = '0';
      fields.fbzx = cfg.fbzx;
    }
    var f = document.createElement('form');
    f.action = cfg.formAction;
    f.method = 'POST';
    f.target = frameName;
    f.acceptCharset = 'UTF-8';
    f.style.display = 'none';
    Object.keys(fields).forEach(function (name) {
      var i = document.createElement('input');
      i.type = 'hidden';
      i.name = name;
      i.value = fields[name];
      f.appendChild(i);
    });
    document.body.appendChild(f);
    f.submit();
    window.setTimeout(function () { if (f.parentNode) { f.parentNode.removeChild(f); } }, 5000);
  }

  function succeed() {
    btn.disabled = false;
    btn.textContent = 'Send me the free check';
    form.querySelectorAll('input, select, button').forEach(function (el) { el.disabled = true; });
    btn.style.display = 'none';
    if (window.umami && typeof window.umami.track === 'function') {
      window.umami.track('free-check-submit', { category: els.category.options[els.category.selectedIndex]
        ? els.category.options[els.category.selectedIndex].text : '' });
    }
    show('ok', '<b>You\'re in the queue.</b> We\'ll run 5 prompts across ChatGPT and Gemini for '
      + els.brand.value.trim() + ' and email the check to ' + els.email.value.trim()
      + ' within one business day (Mon\u2013Fri). A confirmation is on its way to that inbox now \u2014 '
      + 'if it is not there in a few minutes, check the spam folder before writing to '
      + '<a href="mailto:hellomoon7777@gmail.com">hellomoon7777@gmail.com</a>.'
      + '<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.14)">'
      + '<b>Do not want to wait for the queue?</b> The $9 snapshot runs 10 prompts across 2 models, '
      + 'names the competitors taking your place, and comes back in 48 hours: '
      + '<a href="https://payhip.com/b/hR4s3?utm_source=getcitedcheck&amp;utm_medium=free-check-thanks&amp;utm_campaign=precheck-9" '
      + 'data-umami-event="buy-9" data-umami-event-location="free-check-thanks" target="_blank" rel="noopener">get the $9 snapshot</a>. '
      + 'Or look at the <a href="sample-report.html">sample report</a> first.</div>');
  }
})();
