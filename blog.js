// Blog: artículos en content/blog/<slug>.md (Markdown con cabecera entre líneas ---).
// Se leen una vez al arrancar; para publicar uno nuevo, añade el archivo y vuelve a desplegar.
//
// Cabecera de cada artículo:
//   ---
//   title: "Título"
//   excerpt: "Resumen de una o dos frases (sale en la portada, el pie y Google)"
//   date: "2026-11-29"
//   keywords: "palabra, otra palabra"
//   lang: "es"            (opcional; por defecto es)
//   ---
// El slug (la URL) es el nombre del archivo: content/blog/que-es-rutf.md → /blog/que-es-rutf
const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const DIR = path.join(__dirname, 'content', 'blog');
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Cabecera sencilla «clave: valor» (con o sin comillas). No hace falta un parser YAML completo.
function parse(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) data[kv[1]] = kv[2].trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { data, body: m[2] };
}

function load() {
  if (!fs.existsSync(DIR)) return [];
  return fs.readdirSync(DIR)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const slug = file.slice(0, -3);
      if (!SLUG.test(slug)) throw new Error(`blog: nombre de archivo no válido (${file}); usa minúsculas, números y guiones`);
      const { data, body } = parse(fs.readFileSync(path.join(DIR, file), 'utf8'));
      if (!data.title || !data.date || Number.isNaN(Date.parse(data.date))) throw new Error(`blog: a ${file} le falta title o date (AAAA-MM-DD)`);
      return {
        slug,
        title: data.title,
        excerpt: data.excerpt || '',
        date: data.date,
        keywords: data.keywords || '',
        lang: data.lang || 'es',
        // Contenido propio del repositorio (de confianza): Markdown → HTML.
        // Las tablas van en un contenedor con desplazamiento propio (app.js lo hace accesible con teclado).
        html: marked.parse(body).replace(/<table>/g, '<div class="table-scroll"><table>').replace(/<\/table>/g, '</table></div>'),
        minutes: Math.max(1, Math.round(body.split(/\s+/).length / 200)),
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

const POSTS = load();
const BY_SLUG = new Map(POSTS.map((p) => [p.slug, p]));

module.exports = {
  list: () => POSTS,
  get: (slug) => BY_SLUG.get(slug) || null,
  paths: () => ['/blog', ...POSTS.map((p) => `/blog/${p.slug}`)],
};
