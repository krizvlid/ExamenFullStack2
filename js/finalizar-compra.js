const API_BASE_URL = document.querySelector('meta[name="api-base-url"]')?.content || 'http://localhost:8081';
const itemsEl = document.getElementById('checkout-items');
const totalEl = document.getElementById('checkout-total');
const messageEl = document.getElementById('checkout-message');
const form = document.getElementById('checkout-form');
const submitButton = form.querySelector('button[type="submit"]');

function readJson(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key) || 'null');
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

const checkoutCart = readJson('cart', []);
const cart = Array.isArray(checkoutCart) ? checkoutCart : [];
const legacySession = readJson('sake_sesion', null);
const authSession = readJson('sake_auth', null);
const sessionUser = authSession?.usuario || legacySession;
const session = sessionUser?.logueado || sessionUser?.correo ? sessionUser : null;
const nameInput = document.getElementById('checkout-name');
const emailInput = document.getElementById('checkout-email');
const addressInput = document.getElementById('checkout-address');
const addressChoice = document.getElementById('address-choice');
const addressMessage = document.getElementById('address-message');
const addressStorageKey = session
    ? `sake_direccion_${session.id || session.correo}`
    : 'sake_direccion_invitado';

Object.keys(localStorage)
    .filter(key => key.startsWith('sake_tarjetas_'))
    .forEach(key => localStorage.removeItem(key));

function money(value) {
    return `$${Number(value).toLocaleString('es-CL')} CLP`;
}

function cartPrice(item) {
    return Number(String(item.price ?? item.precio ?? 0).replace(/[^0-9]/g, ''));
}

function renderItems() {
    let total = 0;
    itemsEl.replaceChildren();
    cart.forEach(item => {
        const quantity = Number(item.quantity);
        const price = cartPrice(item);
        const line = document.createElement('p');
        const description = document.createElement('span');
        const subtotal = document.createElement('strong');
        description.textContent = `${item.name || item.nombre || 'Producto'} x${quantity}`;
        subtotal.textContent = money(price * quantity);
        line.append(description, subtotal);
        itemsEl.appendChild(line);
        total += price * quantity;
    });
    if (!cart.length) {
        const emptyMessage = document.createElement('p');
        emptyMessage.textContent = 'Tu cesta está vacía.';
        itemsEl.appendChild(emptyMessage);
    }
    totalEl.textContent = money(total);
}

function prepareCustomerFields() {
    if (!session) return;
    nameInput.value = session.nombre || '';
    emailInput.value = session.correo || '';
    nameInput.readOnly = Boolean(session.nombre);
    emailInput.readOnly = Boolean(session.correo);
    document.getElementById('saved-user-message').hidden = false;
    addressMessage.textContent = 'Puedes cambiar esta dirección antes de confirmar el pedido.';
}

function prepareAddressField() {
    const savedAddress = (session && session.direccion) || localStorage.getItem(addressStorageKey) || '';
    addressChoice.replaceChildren();
    if (savedAddress) {
        const savedOption = document.createElement('option');
        savedOption.value = 'saved';
        savedOption.textContent = `Usar mi dirección registrada: ${savedAddress}`;
        addressChoice.appendChild(savedOption);
    }
    const newOption = document.createElement('option');
    newOption.value = 'new';
    newOption.textContent = savedAddress ? 'Usar una dirección nueva' : 'Ingresar una dirección nueva';
    addressChoice.appendChild(newOption);
    if (savedAddress) addressInput.value = savedAddress;

    function updateAddressMode() {
        const useNewAddress = addressChoice.value === 'new';
        addressInput.hidden = !useNewAddress;
        addressInput.required = useNewAddress;
        if (!useNewAddress) addressInput.value = savedAddress;
        else addressInput.value = '';
    }
    addressChoice.addEventListener('change', updateAddressMode);
    updateAddressMode();
}

function showPaymentResult() {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('payment');
    const order = params.get('order');
    if (status === 'approved') {
        localStorage.removeItem('cart');
        messageEl.textContent = `Pago aprobado por Transbank${order ? `. Orden ${order}.` : '.'}`;
    } else if (status === 'rejected') {
        messageEl.textContent = 'Transbank no aprobó el pago. Tu cesta sigue disponible para intentarlo nuevamente.';
    } else if (status === 'cancelled') {
        messageEl.textContent = 'El pago fue cancelado. Tu cesta sigue disponible.';
    } else if (status === 'error') {
        messageEl.textContent = 'No se pudo confirmar el pago. Si ya completaste la operación, contacta a la tienda con tu comprobante.';
    }
}

renderItems();
prepareCustomerFields();
prepareAddressField();
showPaymentResult();

form.addEventListener('submit', async event => {
    event.preventDefault();
    messageEl.textContent = '';
    if (!form.reportValidity()) return;
    if (!cart.length) {
        messageEl.textContent = 'Agrega productos antes de pagar.';
        return;
    }

    const items = cart.map(item => ({
        productoId: Number(item.id),
        cantidad: Number(item.quantity),
    }));
    if (items.some(item => !Number.isSafeInteger(item.productoId) || item.productoId < 1
            || !Number.isSafeInteger(item.cantidad) || item.cantidad < 1)) {
        messageEl.textContent = 'Hay productos inválidos en la cesta. Actualízala e inténtalo nuevamente.';
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'CONECTANDO CON TRANSBANK...';
    try {
        const response = await fetch(`${API_BASE_URL}/api/v1/pagos/transbank`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nombre: nameInput.value.trim(),
                correo: emailInput.value.trim(),
                direccion: addressInput.value.trim(),
                items,
            }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(result.message || `No se pudo iniciar el pago (${response.status}).`);
        }
        if (!result.url || !result.token) {
            throw new Error('El backend no devolvió los datos de redirección de Transbank.');
        }

        localStorage.setItem(addressStorageKey, addressInput.value.trim());
        const paymentForm = document.createElement('form');
        paymentForm.method = 'POST';
        paymentForm.action = result.url;
        const tokenInput = document.createElement('input');
        tokenInput.type = 'hidden';
        tokenInput.name = 'token_ws';
        tokenInput.value = result.token;
        paymentForm.appendChild(tokenInput);
        document.body.appendChild(paymentForm);
        paymentForm.submit();
    } catch (error) {
        messageEl.textContent = error instanceof Error ? error.message : 'No se pudo iniciar el pago.';
        submitButton.disabled = false;
        submitButton.textContent = 'CONFIRMAR PEDIDO';
    }
});
