// Frames one tenant's LumaScanner embed page from the query string.
// Only the hosts below can be framed. The page's CSP allows the same list.
(function () {
  'use strict';

  const HOSTS = {
    uat: 'https://uat.lumascanner.com',
    dev: 'https://dev.lumascanner.com',
    prod: 'https://platform.lumascanner.com',
  };
  const DEFAULT_ENV = 'uat';
  const TENANT_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

  const $ = function (id) { return document.getElementById(id); };
  const form = document.querySelector('form');
  const tenantInput = $('tenant');
  const tenantField = $('tenant-field');
  const tenantMark = $('tenant-mark');
  const tenantCheck = $('tenant-check');
  const stepTenant = $('step-tenant');
  const stepGo = $('step-go');
  const goButton = $('go');
  const preview = $('preview');
  const prodNote = $('prod-note');
  const status = $('status');
  const live = $('live');
  const frame = $('luma');
  const frameUrl = $('frame-url');
  const pill = $('pill');
  const pillText = $('pill-text');
  const openLink = $('open');
  const copyButton = $('copy');
  const signOutButton = $('sign-out');
  const toast = $('toast');

  $('tip-refused').textContent =
    'This site (' + window.location.host + ") isn't on the tenant's allowed host list for that environment yet. Ask for it to be added.";

  function selectedEnv() {
    const checked = form.querySelector('input[name="env"]:checked');
    return checked ? checked.value : DEFAULT_ENV;
  }

  function normalise(value) {
    return value.trim().toLowerCase();
  }

  function captureUrl(env, tenant) {
    return HOSTS[env] + '/embed/' + tenant + '/capture';
  }

  // Updates the checks, step markers and address preview as the user types or picks.
  // `strict` shows an error for an incomplete id (on submit), not just a hint.
  function refresh(strict) {
    const env = selectedEnv();
    const tenant = normalise(tenantInput.value);
    const valid = TENANT_PATTERN.test(tenant);

    prodNote.hidden = env !== 'prod';

    tenantField.classList.toggle('is-ok', valid);
    tenantField.classList.toggle('is-bad', !valid && tenant !== '' && (strict || tenant.length >= 36));
    tenantMark.textContent = valid ? '✓' : tenantField.classList.contains('is-bad') ? '!' : '';
    stepTenant.classList.toggle('done', valid);
    stepGo.classList.toggle('done', valid);
    goButton.setAttribute('aria-disabled', valid ? 'false' : 'true');

    tenantCheck.className = 'check';
    if (valid) {
      tenantCheck.textContent = "Looks good, that's a valid tenant id.";
      tenantCheck.classList.add('ok');
    } else if (tenant === '') {
      tenantCheck.textContent = strict ? 'Paste a tenant id first.' : '';
      if (strict) tenantCheck.classList.add('bad');
    } else if (tenantField.classList.contains('is-bad')) {
      tenantCheck.textContent = "That isn't a valid tenant id. It should look like 00000000-0000-0000-0000-000000000000.";
      tenantCheck.classList.add('bad');
    } else {
      tenantCheck.textContent = tenant.length + ' of 36 characters';
    }

    if (valid) {
      preview.textContent = captureUrl(env, tenant);
      preview.classList.remove('empty');
    } else {
      preview.textContent = 'Paste a tenant id to see the address';
      preview.classList.add('empty');
    }
    return valid;
  }

  form.addEventListener('change', function () { refresh(false); });
  tenantInput.addEventListener('input', function () { refresh(false); });
  form.addEventListener('submit', function (event) {
    if (!refresh(true)) {
      event.preventDefault();
      tenantInput.focus();
      return;
    }
    tenantInput.value = normalise(tenantInput.value);
  });

  // Restore the choices from the link.
  const params = new URLSearchParams(window.location.search);
  const env = params.get('env') || DEFAULT_ENV;
  const tenant = normalise(params.get('tenant') || '');
  const envKnown = Object.prototype.hasOwnProperty.call(HOSTS, env);

  form.querySelector('input[name="env"][value="' + (envKnown ? env : DEFAULT_ENV) + '"]').checked = true;
  tenantInput.value = tenant;
  refresh(tenant !== '');

  function fail(message) {
    status.textContent = message;
    status.hidden = false;
  }

  if (tenant === '') {
    return;
  }
  if (!envKnown) {
    fail('Pick UAT, Dev or Prod. "' + env + '" is not an environment this page knows.');
    return;
  }
  if (!TENANT_PATTERN.test(tenant)) {
    fail('The tenant id must be a UUID, like 00000000-0000-0000-0000-000000000000.');
    return;
  }

  const origin = HOSTS[env];
  const url = captureUrl(env, tenant);

  frame.addEventListener('load', function () {
    pill.classList.add('ok');
    pillText.textContent = 'Done';
  });
  frame.src = url;
  frameUrl.textContent = url.replace(/^https:\/\//, '');
  frameUrl.title = url;
  openLink.href = url;
  live.hidden = false;
  live.scrollIntoView({ behavior: 'smooth', block: 'start' });

  let toastTimer;
  function say(message) {
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.textContent = ''; }, 2500);
  }

  copyButton.addEventListener('click', function () {
    const link = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(
        function () { say('Link copied'); },
        function () { say('Copy failed. Copy the address bar instead.'); },
      );
    } else {
      say('Copy the address bar to share this test.');
    }
  });

  // The host sends this when its own user signs out. Only the framed origin receives it.
  signOutButton.addEventListener('click', function () {
    frame.contentWindow.postMessage({ type: 'lumascanner:sign-out' }, origin);
    say('Sign-out sent to the frame');
  });
})();
