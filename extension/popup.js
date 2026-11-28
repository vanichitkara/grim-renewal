import { grantedSites, releaseGrants } from './grants.js';

const sites = document.getElementById('sites');
const btn = document.getElementById('release');

async function paint() {
  const list = await grantedSites(chrome.permissions);
  sites.textContent = list.length
    ? `Can reach: ${list.join(', ')}. Access ends when the cancel ends.`
    : 'No site access. The Reaper asks again for one site when you cancel.';
  btn.hidden = list.length === 0;
}

btn.addEventListener('click', async () => {
  btn.disabled = true;
  await releaseGrants(chrome.permissions);
  btn.disabled = false;
  await paint();
});

void paint();
