document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  document.querySelectorAll('[data-sidebar-toggle]').forEach((button) => {
    button.addEventListener('click', () => body.classList.toggle('sidebar-open'));
  });

  document.querySelectorAll('.alert-close').forEach((button) => {
    button.addEventListener('click', () => button.closest('.alert').remove());
  });

  const productSelect = document.querySelector('select[name="product_id"]');
  const quantityInput = document.querySelector('input[name="quantity"]');
  const totalElement = document.querySelector('[data-total]');
  const stockHint = document.querySelector('[data-stock-hint]');
  const rupiah = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value || 0);

  const updatePurchasePreview = () => {
    const option = productSelect?.selectedOptions[0];
    const price = Number(option?.dataset.price || 0);
    const stock = Number(option?.dataset.stock || 0);
    const unit = option?.dataset.unit || 'unit';
    const quantity = Number(quantityInput?.value || 0);
    if (stockHint) stockHint.textContent = option?.value ? `Stok tersedia: ${stock} ${unit}` : 'Pilih produk untuk melihat stok';
    if (quantityInput && option?.value) quantityInput.max = stock;
    if (totalElement) totalElement.textContent = rupiah(price * quantity).replace(',00', '');
  };

  productSelect?.addEventListener('change', updatePurchasePreview);
  quantityInput?.addEventListener('input', updatePurchasePreview);
  updatePurchasePreview();

  document.querySelectorAll('[data-confirm]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      if (!window.confirm(form.dataset.confirm)) event.preventDefault();
    });
  });
});
