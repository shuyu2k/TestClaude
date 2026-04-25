const form = document.getElementById('item-form');
const formMsg = document.getElementById('form-msg');
const listings = document.getElementById('listings');
const emptyMsg = document.getElementById('empty-msg');

const formatPrice = (n) => `$${Number(n).toFixed(2)}`;
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

async function loadItems() {
  const res = await fetch('/api/items');
  const items = await res.json();
  listings.innerHTML = '';
  emptyMsg.hidden = items.length > 0;
  for (const item of items) {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <img src="${item.image}" alt="" />
      <div class="card-body">
        <div class="price">${formatPrice(item.price)}</div>
        <div class="desc">${escapeHtml(item.description)}</div>
        <button class="delete" data-id="${item.id}">Remove</button>
      </div>
    `;
    listings.appendChild(card);
  }
}

listings.addEventListener('click', async (e) => {
  if (!e.target.classList.contains('delete')) return;
  const id = e.target.dataset.id;
  if (!confirm('Remove this listing?')) return;
  await fetch(`/api/items/${id}`, { method: 'DELETE' });
  loadItems();
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formMsg.textContent = '';
  formMsg.className = 'msg';
  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  try {
    const res = await fetch('/api/items', { method: 'POST', body: new FormData(form) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    formMsg.textContent = 'Item listed!';
    formMsg.classList.add('success');
    form.reset();
    loadItems();
  } catch (err) {
    formMsg.textContent = err.message;
    formMsg.classList.add('error');
  } finally {
    submitBtn.disabled = false;
  }
});

loadItems();
