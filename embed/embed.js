// Frames one tenant's LumaScanner embed page from the query string.
// Only the hosts below can be framed. The page's CSP allows the same list.
(function () {
  'use strict';

  const HOSTS = {
    uat: 'https://uat.lumascanner.com',
    dev: 'https://dev.lumascanner.com',
    prod: 'https://platform.lumascanner.com',
  };
  const TENANT_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const JOB_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

  const params = new URLSearchParams(window.location.search);
  const form = document.querySelector('form');
  const status = document.getElementById('status');
  const actions = document.getElementById('actions');
  const frame = document.getElementById('luma');
  const openLink = document.getElementById('open');
  const signOutButton = document.getElementById('sign-out');

  const env = params.get('env') || 'uat';
  const tenant = (params.get('tenant') || '').trim().toLowerCase();
  const job = (params.get('job') || '').trim();

  form.elements.env.value = env in HOSTS ? env : 'uat';
  form.elements.tenant.value = tenant;
  form.elements.job.value = job;

  function show(message, isError) {
    status.textContent = message;
    status.classList.toggle('error', isError);
    status.hidden = false;
  }

  if (tenant === '') {
    show('Enter a tenant id and press Load.', false);
    return;
  }
  if (!(env in HOSTS)) {
    show('Pick UAT, Dev or Prod.', true);
    return;
  }
  if (!TENANT_PATTERN.test(tenant)) {
    show('The tenant id must be a UUID.', true);
    return;
  }
  if (job !== '' && !JOB_PATTERN.test(job)) {
    show('The job id may only hold letters, digits and hyphens.', true);
    return;
  }

  const origin = HOSTS[env];
  const path = '/embed/' + tenant + '/capture' + (job === '' ? '' : '/' + encodeURIComponent(job));
  const url = origin + path;

  frame.src = url;
  frame.hidden = false;
  openLink.href = url;
  actions.hidden = false;
  show(
    'Framing ' + url + '. If the frame says the site refused to connect, the edge does not list ' +
      window.location.origin + ' for this tenant yet. A signed-out frame shows "Open in LumaScanner". ' +
      'Sign-in inside the frame comes in a later release.',
    false,
  );

  // The host sends this when its own user signs out. Only the framed origin receives it.
  signOutButton.addEventListener('click', function () {
    frame.contentWindow.postMessage({ type: 'lumascanner:sign-out' }, origin);
  });
})();
