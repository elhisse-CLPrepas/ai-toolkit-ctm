const steps = [...document.querySelectorAll('.step')];
const stepBtns = [...document.querySelectorAll('.step-btn')];
const form = document.getElementById('manualForm');
const preview = document.getElementById('manualPreview');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const exportPdfBtn = document.getElementById('exportPdfBtn');
const exportMdBtn = document.getElementById('exportMdBtn');
const exportStatus = document.getElementById('exportStatus');
let currentStep = 1;

const chapterDefinitions = [
  { key: 'chapterScope', title: '1. Contexte et périmètre' },
  { key: 'chapterRoles', title: '2. Gouvernance et rôles' },
  { key: 'chapterProcedures', title: '3. Procédures opératoires' },
  { key: 'chapterCompliance', title: '4. Qualité, sécurité et conformité' },
  { key: 'chapterAnnexes', title: '5. Annexes' }
];

const escapeHtml = (text = '') => text
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;');

function readForm() {
  return Object.fromEntries(new FormData(form).entries());
}

function formatParagraphs(text = '') {
  return escapeHtml(text).replaceAll('\n', '<br>');
}

function getChapters(data) {
  return chapterDefinitions
    .map((chapter) => ({ ...chapter, content: (data[chapter.key] || '').trim() }))
    .filter((chapter) => chapter.content);
}

function buildManualMarkup(data) {
  const chapters = getChapters(data);
  const tocMarkup = chapters
    .map((chapter) => `<li>${escapeHtml(chapter.title)}</li>`)
    .join('');

  const chapterMarkup = chapters
    .map((chapter) => `
      <section>
        <h3>${escapeHtml(chapter.title)}</h3>
        <p>${formatParagraphs(chapter.content)}</p>
      </section>
    `)
    .join('');

  return `
    <article>
      <h2>Manuel opératoire — ${escapeHtml(data.projectName || 'Projet laboratoire numérique')}</h2>
      <p><strong>Laboratoire :</strong> ${escapeHtml(data.labName || '')}</p>
      <p><strong>Responsable :</strong> ${escapeHtml(data.owner || 'Non renseigné')}</p>
      <p><strong>Version :</strong> ${escapeHtml(data.version || 'Brouillon')}</p>

      <h3>Objet du manuel</h3>
      <p>${formatParagraphs(data.purpose || '')}</p>

      <h3>Table des chapitres</h3>
      <ol>${tocMarkup || '<li>Aucun chapitre saisi</li>'}</ol>

      ${chapterMarkup || '<p>Aucun contenu de chapitre disponible.</p>'}
    </article>
  `;
}

function buildMarkdown(data) {
  const chapters = getChapters(data);
  const toc = chapters.map((chapter) => `- ${chapter.title}`).join('\n');
  const body = chapters
    .map((chapter) => `## ${chapter.title}\n\n${chapter.content}`)
    .join('\n\n');

  return `# Manuel opératoire — ${data.projectName || 'Projet laboratoire numérique'}\n\n`
    + `**Laboratoire :** ${data.labName || ''}\n\n`
    + `**Responsable :** ${data.owner || 'Non renseigné'}\n\n`
    + `**Version :** ${data.version || 'Brouillon'}\n\n`
    + `## Objet du manuel\n\n${data.purpose || ''}\n\n`
    + `## Table des chapitres\n\n${toc || '- Aucun chapitre saisi'}\n\n`
    + `${body || 'Aucun contenu de chapitre disponible.'}\n`;
}

function renderPreview() {
  preview.innerHTML = buildManualMarkup(readForm());
}

function setStep(step) {
  currentStep = Math.min(4, Math.max(1, step));
  steps.forEach((el) => el.classList.toggle('active', Number(el.dataset.step) === currentStep));
  stepBtns.forEach((el) => el.classList.toggle('active', Number(el.dataset.step) === currentStep));
  prevBtn.disabled = currentStep === 1;
  nextBtn.disabled = currentStep === 4;

  if (currentStep >= 3) renderPreview();
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function exportPdf() {
  try {
    exportStatus.textContent = 'Génération du PDF en cours...';
    renderPreview();

    const root = document.createElement('div');
    root.id = 'pdfRenderRoot';
    root.innerHTML = `<div class="cv-preview">${buildManualMarkup(readForm())}</div>`;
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
    pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    pdf.save('manuel-operatoire.pdf');

    root.remove();
    exportStatus.textContent = 'PDF généré avec succès ✅';
  } catch (error) {
    exportStatus.textContent = `Erreur export PDF: ${error.message}`;
    console.error(error);
  }
}

function exportMarkdown() {
  const data = readForm();
  const markdown = buildMarkdown(data);
  downloadFile('manuel-operatoire.md', markdown, 'text/markdown;charset=utf-8');
  exportStatus.textContent = 'Fichier Markdown généré avec succès ✅';
}

stepBtns.forEach((btn) => {
  btn.addEventListener('click', () => setStep(Number(btn.dataset.step)));
});

nextBtn.addEventListener('click', () => setStep(currentStep + 1));
prevBtn.addEventListener('click', () => setStep(currentStep - 1));
form.addEventListener('input', () => {
  if (currentStep >= 3) renderPreview();
});
exportPdfBtn.addEventListener('click', exportPdf);
exportMdBtn.addEventListener('click', exportMarkdown);

setStep(1);
