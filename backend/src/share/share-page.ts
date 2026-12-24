const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function clip(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export type SharePageContent = {
  /** Page and preview title. */
  title: string;
  /** Short preview text. */
  description: string;
  /** Lines shown on the page under the title. */
  facts: string[];
  imageUrl: string | null;
  canonicalUrl: string | null;
  appUrl: string | null;
  deepLink: string | null;
  unavailable?: boolean;
};

/**
 * A small public page for a shared offer or store. WhatsApp, Facebook and
 * Telegram read its Open Graph tags to show a preview card with the Affario
 * name and the offer picture.
 */
export function renderSharePage(content: SharePageContent): string {
  const title = escapeHtml(clip(content.title, 90));
  const description = escapeHtml(clip(content.description, 200));
  const meta: string[] = [
    `<meta property="og:site_name" content="أفاريو Affario">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="ar_LY">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta name="description" content="${description}">`,
    `<meta name="twitter:card" content="${content.imageUrl ? "summary_large_image" : "summary"}">`,
  ];
  if (content.imageUrl) meta.push(`<meta property="og:image" content="${escapeHtml(content.imageUrl)}">`);
  if (content.canonicalUrl) meta.push(`<meta property="og:url" content="${escapeHtml(content.canonicalUrl)}">`);
  if (content.unavailable) meta.push(`<meta name="robots" content="noindex">`);

  const facts = content.facts
    .filter((fact) => fact.trim().length > 0)
    .map((fact) => `<li>${escapeHtml(clip(fact, 160))}</li>`)
    .join("");
  const image = content.imageUrl
    ? `<img class="hero" src="${escapeHtml(content.imageUrl)}" alt="">`
    : "";
  const buttons: string[] = [];
  if (content.deepLink && !content.unavailable) {
    buttons.push(`<a class="button" href="${escapeHtml(content.deepLink)}">افتح في تطبيق أفاريو</a>`);
  }
  if (content.appUrl) {
    buttons.push(
      `<a class="button ${buttons.length ? "secondary" : ""}" href="${escapeHtml(content.appUrl)}">حمّل أفاريو</a>`,
    );
  }

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | أفاريو</title>
${meta.join("\n")}
<style>
  body { margin: 0; font-family: Tahoma, Arial, sans-serif; background: #f6f8fc; color: #14213d; }
  main { max-width: 520px; margin: 0 auto; padding: 20px 16px 40px; }
  .brand { color: #155eef; font-weight: 700; margin-bottom: 12px; }
  .card { background: #fff; border: 1px solid #e6eaf2; border-radius: 18px; overflow: hidden; }
  .hero { width: 100%; max-height: 320px; object-fit: cover; display: block; }
  .body { padding: 16px; }
  h1 { font-size: 22px; margin: 0 0 8px; }
  p { color: #475467; line-height: 1.7; margin: 0 0 12px; }
  ul { margin: 0 0 16px; padding: 0 18px 0 0; line-height: 1.9; }
  .button { display: block; text-align: center; background: #155eef; color: #fff; text-decoration: none;
    padding: 12px; border-radius: 12px; font-weight: 700; margin-top: 8px; }
  .button.secondary { background: #fff; color: #155eef; border: 1px solid #155eef; }
</style>
</head>
<body>
<main>
  <div class="brand">أفاريو · عروض طرابلس</div>
  <div class="card">
    ${image}
    <div class="body">
      <h1>${title}</h1>
      <p>${description}</p>
      ${facts ? `<ul>${facts}</ul>` : ""}
      ${buttons.join("\n      ")}
    </div>
  </div>
</main>
</body>
</html>`;
}
