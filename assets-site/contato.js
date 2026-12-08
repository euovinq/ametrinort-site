const form = document.querySelector('.ametrino-contact-form');
const submitButton = form.querySelector('button[type="submit"]');

const status = document.createElement('p');
status.setAttribute('role', 'status');
status.style.cssText = 'font-size: .9em; margin: 0;';

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitButton.disabled || !form.reportValidity()) return;

  const fields = new FormData(form);
  status.textContent = '';
  if (fields.get('website')) return;
  fields.delete('website');

  const endpoint = (form.dataset.endpoint || '').trim();
  if (!endpoint) {
    const subject = fields.get('subject') || 'Contato pelo site Ametrino';
    const body = [
      `Nome: ${fields.get('name')}`,
      `Telefone: ${fields.get('phone')}`,
      `E-mail: ${fields.get('email')}`,
      `Assunto: ${subject}`,
      '',
      'Mensagem:',
      fields.get('message'),
    ].join('\r\n');

    window.location.href = `mailto:contato@ametrinort.com.br?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return;
  }

  form.append(status);
  submitButton.disabled = true;
  status.textContent = 'Enviando mensagem…';
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: fields,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    form.reset();
    status.textContent = 'Mensagem enviada com sucesso.';
  } catch {
    status.textContent = 'Não foi possível enviar a mensagem. Tente novamente.';
  } finally {
    submitButton.disabled = false;
  }
});
