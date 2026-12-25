// Group controls are available to the creator inside the account area.
function stopCommunityPolling() {
  if (state.communityPoll) clearInterval(state.communityPoll);
  state.communityPoll = null;
  state.activeCommunityGroup = null;
}

const originalRenderAccountActivity = renderAccountActivity;
renderAccountActivity = function (tab) {
  if (tab !== 'groups') stopCommunityPolling();
  return originalRenderAccountActivity(tab);
};
const originalLogout = logout;
logout = function (...args) {
  stopCommunityPolling();
  return originalLogout(...args);
};
document.querySelector('#closeAccountActivity')?.addEventListener('click', stopCommunityPolling);

refreshCommunityMessages = async function (id) {
  if (state.activeCommunityGroup !== id || state.activityTab !== 'groups' || document.querySelector('#accountActivity')?.hidden || !state.token) return;
  try {
    const rows = await api(`/community/groups/${id}/messages`);
    const host = document.querySelector('#communityMessages');
    if (!host || state.activeCommunityGroup !== id) return;
    const signature = rows.map(row => row.id).join(',');
    if (host.dataset.signature === signature) return;
    const nearBottom = host.scrollHeight - host.scrollTop - host.clientHeight < 40;
    host.innerHTML = rows.map(m => `<article><b>${escapeHtml(m.senderName)}</b><small>${escapeHtml(m.village || '')}</small><p>${escapeHtml(m.message)}</p><time>${new Date(m.createdAt).toLocaleString(state.locale === 'mr' ? 'mr-IN' : 'en-IN')}</time></article>`).join('');
    host.dataset.signature = signature;
    if (nearBottom) host.scrollTop = host.scrollHeight;
  } catch { /* Keep the current conversation visible until the next refresh. */ }
};

const originalLoadCommunityGroups = loadCommunityGroups;
loadCommunityGroups = async function () {
  await originalLoadCommunityGroups();
  const host = document.querySelector('#communityGroups');
  if (!host || !state.token || !hasFarmerRole()) return;
  try {
    const groups = await api('/community/groups');
    if (!host.isConnected) return;
    host.querySelectorAll('.community-group-card').forEach(card => {
      const id = card.querySelector('[data-community-open], [data-community-join]')?.dataset.communityOpen || card.querySelector('[data-community-join]')?.dataset.communityJoin;
      if (!groups.some(g => g.id === id && g.canManage)) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'secondary-button';
      button.dataset.manageGroup = id;
      button.textContent = state.locale === 'mr' ? 'गट व्यवस्थापन' : 'Manage group';
      card.lastElementChild.append(button);
    });
  } catch { /* The group list already displays its own loading errors. */ }
};

async function showGroupManager(id) {
  const host = document.querySelector('#communityChat');
  if (!host) return;
  try {
    const [groups, members] = await Promise.all([api('/community/groups'), api(`/community/groups/${id}/members`)]);
    const group = groups.find(g => g.id === id && g.canManage);
    if (!group) return;
    if (state.communityPoll) clearInterval(state.communityPoll);
    const mr = state.locale === 'mr';
    host.innerHTML = `<form class="portal-form" id="manageCommunityForm" data-group="${id}">
      <h3 class="wide">${mr ? 'गट व्यवस्थापन' : 'Manage group'}</h3>
      <label>${mr ? 'गटाचे नाव' : 'Group name'}<input name="name" required maxlength="120" value="${escapeHtml(group.name)}"></label>
      <label>${mr ? 'ठिकाण' : 'Locality'}<input name="locality" maxlength="160" value="${escapeHtml(group.locality || '')}"></label>
      <label class="wide">${mr ? 'माहिती' : 'Description'}<textarea name="description" required maxlength="1000">${escapeHtml(group.description)}</textarea></label>
      <div class="wide"><button class="primary-button">${mr ? 'जतन करा' : 'Save changes'}</button></div>
      <label class="wide">${mr ? 'नवीन व्यवस्थापक' : 'Transfer ownership'}<select name="member" ${members.filter(m => m.userId !== state.user.userId).length ? '' : 'disabled'}><option value="">${mr ? 'सदस्य निवडा' : 'Choose a member'}</option>${members.filter(m => m.userId !== state.user.userId).map(m => `<option value="${m.userId}">${escapeHtml(m.name)}</option>`).join('')}</select></label>
      <div class="wide"><button type="button" class="secondary-button" data-transfer-group="${id}">${mr ? 'हक्क हस्तांतरित करा' : 'Transfer ownership'}</button>
      <button type="button" class="text-button danger-text" data-close-group="${id}">${mr ? 'गट बंद करा' : 'Close group'}</button>
      <button type="button" class="text-button" data-return-group="${id}">${mr ? 'चॅट उघडा' : 'Open chat'}</button></div></form>`;
  } catch (e) { toast(e.message); }
}

document.addEventListener('click', async event => {
  const button = event.target.closest('[data-manage-group],[data-transfer-group],[data-close-group],[data-return-group]');
  if (!button) return;
  const d = button.dataset;
  if (d.manageGroup) return void showGroupManager(d.manageGroup);
  if (d.returnGroup) return void openCommunityGroup(d.returnGroup);
  try {
    if (d.transferGroup) {
      const memberId = document.querySelector('#manageCommunityForm [name="member"]')?.value;
      if (!memberId) return toast(state.locale === 'mr' ? 'सदस्य निवडा.' : 'Choose a member first.');
      await api(`/community/groups/${d.transferGroup}/transfer`, {method:'POST', body:JSON.stringify({memberId})});
    } else if (d.closeGroup) {
      if (!confirm(state.locale === 'mr' ? 'हा गट बंद करायचा का?' : 'Close this group?')) return;
      await api(`/community/groups/${d.closeGroup}`, {method:'DELETE'});
    }
    await loadCommunityGroups();
    document.querySelector('#communityChat').innerHTML = '';
    toast(state.locale === 'mr' ? 'गट अद्ययावत झाला.' : 'Group updated.');
  } catch (e) { toast(e.message); }
});

document.addEventListener('submit', async event => {
  const form = event.target.closest('#manageCommunityForm');
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form);
  try {
    await api(`/community/groups/${form.dataset.group}`, {method:'PUT', body:JSON.stringify({name:data.get('name').trim(), description:data.get('description').trim(), locality:data.get('locality').trim() || null})});
    await loadCommunityGroups();
    await openCommunityGroup(form.dataset.group);
    toast(state.locale === 'mr' ? 'बदल जतन झाले.' : 'Changes saved.');
  } catch (e) { toast(e.message); }
});

// Pickup orders have no delivery route. Show the steps appropriate to the order.
renderCustomerOrder = function (order) {
  const mr = state.locale === 'mr';
  const pickup = order.deliveryType === 'SHOP_PICKUP';
  const steps = pickup ? ['PENDING','CONFIRMED','PACKED','DELIVERED'] : ['PENDING','CONFIRMED','PACKED','OUT_FOR_DELIVERY','DELIVERED'];
  const labels = mr ? ['ऑर्डर मिळाली','मान्य झाली','पॅक झाली',...(pickup ? ['घेतली'] : ['डिलिव्हरीसाठी निघाली','पोहोचली'])] : ['Order placed','Accepted','Packed',...(pickup ? ['Collected'] : ['Out for delivery','Delivered'])];
  const current = order.status === 'DISPATCHED' ? 3 : steps.indexOf(order.status);
  const timeline = order.status === 'CANCELLED' ? `<p class="order-cancelled">${mr ? 'ऑर्डर रद्द झाली' : 'Order cancelled'}</p>` : `<ol class="order-timeline">${steps.map((step,i) => `<li class="${i < current ? 'done' : i === current ? 'current' : ''}"><i></i><span>${labels[i]}</span></li>`).join('')}</ol>`;
  return `<article class="customer-order-card"><div class="order-summary"><b>${mr ? 'ऑर्डर' : 'Order'} #${escapeHtml(order.id.slice(0,8).toUpperCase())}</b><span class="status-pill">${escapeHtml(order.status.replaceAll('_',' '))}</span><small>${escapeHtml(order.shopName || '')} · ${new Date(order.orderDate).toLocaleDateString(mr ? 'mr-IN' : 'en-IN')}</small><strong>${formatMoney(order.totalAmount)}</strong></div>${timeline}<div class="order-items">${(order.items || []).map(item => `<span>${escapeHtml(item.productName)} × ${item.quantity}</span>`).join('')}</div></article>`;
};
