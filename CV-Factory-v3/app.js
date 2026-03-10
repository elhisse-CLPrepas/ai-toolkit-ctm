const steps = [...document.querySelectorAll('.step')];
const stepBtns = [...document.querySelectorAll('.step-btn')];
const form = document.getElementById('cvForm');
const preview = document.getElementById('cvPreview');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const exportPdfBtn = document.getElementById('exportPdfBtn');
const exportStatus = document.getElementById('exportStatus');
let currentStep = 1;

const escapeHtml = (text = '') => text
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

function readForm() {
  return Object.fromEntries(new FormData(form).entries());
}

function buildCvMarkup(data) {
  const skills = (data.skills || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => `<li>${escapeHtml(s)}</li>`)
    .join('');

  return `
    <article>
      <h2>${escapeHtml(data.fullName || '')}</h2>
      <p><strong>${escapeHtml(data.title || '')}</strong></p>
      <p>${escapeHtml(data.email || '')} · ${escapeHtml(data.phone || '')}</p>

      <h3>Profil</h3>
      <p>${escapeHtml(data.summary || '').replaceAll('\n', '<br>')}</p>

      <h3>Expériences</h3>
      <p>${escapeHtml(data.exp1 || '').replaceAll('\n', '<br>')}</p>
      <p>${escapeHtml(data.exp2 || '').replaceAll('\n', '<br>')}</p>

      <h3>Compétences</h3>
      <ul>${skills}</ul>
    </article>
  `;
}

function renderPreview() {
  preview.innerHTML = buildCvMarkup(readForm());
}

function setStep(step) {
  currentStep = Math.min(4, Math.max(1, step));
  steps.forEach((el) => el.classList.toggle('active', Number(el.dataset.step) === currentStep));
  stepBtns.forEach((el) => el.classList.toggle('active', Number(el.dataset.step) === currentStep));
  prevBtn.disabled = currentStep === 1;
  nextBtn.disabled = currentStep === 4;

  if (currentStep >= 3) renderPreview();
}

async function exportPdf() {
  try {
    exportStatus.textContent = 'Génération du PDF en cours...';
    renderPreview();

    const root = document.createElement('div');
    root.id = 'pdfRenderRoot';
    root.innerHTML = `<div class="cv-preview">${buildCvMarkup(readForm())}</div>`;
    document.body.appendChild(root);

    await document.fonts?.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const target = root.firstElementChild;
    const canvas = await html2canvas(target, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false
    });

    const imgData = canvas.toDataURL('image/png', 1.0);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const pageWidth = 210;
    const pageHeight = 297;
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
    pdf.save('cv-factory-v3.pdf');

    root.remove();
    exportStatus.textContent = 'PDF généré avec succès ✅';
  } catch (error) {
    exportStatus.textContent = `Erreur export PDF: ${error.message}`;
    console.error(error);
  }
}

stepBtns.forEach((btn) => {
  btn.addEventListener('click', () => setStep(Number(btn.dataset.step)));
});

nextBtn.addEventListener('click', () => setStep(currentStep + 1));
prevBtn.addEventListener('click', () => setStep(currentStep - 1));
form.addEventListener('input', () => { if (currentStep >= 3) renderPreview(); });
exportPdfBtn.addEventListener('click', exportPdf);

setStep(1);
