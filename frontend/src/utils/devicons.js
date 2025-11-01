// Utility to map noisy language names to devicon icon names and URLs.
export function getDeviconName(language) {
  if (!language) return null;
  const raw = String(language).toLowerCase().trim();

  // common explicit aliases
  const aliases = {
    js: "javascript",
    javascript: "javascript",
    ts: "typescript",
    typescript: "typescript",
    py: "python",
    python: "python",
    java: "java",
    php: "php",
    ruby: "ruby",
    c: "c",
    cpp: "cplusplus",
    cplusplus: "cplusplus",
    "c++": "cplusplus",
    csharp: "csharp",
    "c#": "csharp",
    go: "go",
    golang: "go",
    kotlin: "kotlin",
    swift: "swift",
    rust: "rust",
    react: "react",
    vue: "vuejs",
    angular: "angularjs",
    html: "html5",
    html5: "html5",
    css: "css3",
    css3: "css3",
    sql: "mysql",
    mysql: "mysql",
    node: "nodejs",
    nodejs: "nodejs",
    dbms: "dbms",
    database: "dbms",
  };

  if (aliases[raw]) return aliases[raw];

  // fallback: remove spaces and punctuation, convert # -> sharp, ++ -> plusplus
  let cleaned = raw.replace(/\s+/g, "").replace(/\+/g, "plus").replace(/#/g, "sharp").replace(/[^a-z0-9]/g, "");
  if (!cleaned) return null;
  return cleaned;
}

export function getDeviconUrl(language) {
  const name = getDeviconName(language);
  if (!name) return null;
  // For custom/local icons include them in public/icons and return local path
  const localIcons = ["dbms"];
  if (localIcons.includes(name)) return `/icons/${name}.svg`;

  return `https://cdn.jsdelivr.net/gh/devicons/devicon/icons/${name}/${name}-original.svg`;
}
