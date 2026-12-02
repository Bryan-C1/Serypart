const damerauLevenshteinDistance = (left, right) => {
  const matrix = Array.from(
    { length: left.length + 1 },
    () => Array(right.length + 1).fill(0)
  );
  for (let i = 0; i <= left.length; i += 1) matrix[i][0] = i;
  for (let j = 0; j <= right.length; j += 1) matrix[0][j] = j;
  for (let i = 1; i <= left.length; i += 1) {
    for (let j = 1; j <= right.length; j += 1) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && left[i - 1] === right[j - 2] && left[i - 2] === right[j - 1]) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + cost);
      }
    }
  }
  return matrix[left.length][right.length];
};

const providers = {
  gmail: "gmail.com",
  hotmail: "hotmail.com",
  outlook: "outlook.com",
  yahoo: "yahoo.com",
  icloud: "icloud.com",
};

const knownMisspelledDomains = {
  "ga.com": "gmail.com",
  "gml.com": "gmail.com",
  "gles.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gholeil.com": "gmail.com",
  "gli.com": "gmail.com",
  "gmailc.com": "gmail.com",
  "gmali.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gamil.com": "gmail.com",
  "glmai.com": "gmail.com",
  "gemail.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cmo": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
};

const providerAliases = {
  gmail: [
    "gles", "gless", "gholeil", "gmal", "gml", "gmil", "gmai", "gmali", "gamil",
    "gmaeil", "gemail", "gmeil", "gnail", "gmsil", "gmaol", "gmaul",
    "gmaik", "gmaim", "gmaio", "gmaile", "gimail", "gmailc",
  ],
  hotmail: [
    "hotmai", "hotmial", "hotmal", "hotmil", "hotamil", "hotnail",
    "hotmeil", "hotmaill", "hormail", "homail", "hotmali", "hotmaile",
  ],
  outlook: [
    "outlok", "outloo", "outook", "otlook", "outllok", "outllook",
    "outloook", "outlock", "outlokk", "outluk", "outlool", "outloock",
  ],
  yahoo: ["yaho", "yhoo", "yahho", "yhaoo", "yaoo", "yahooo", "yaho0"],
  icloud: ["iclud", "icoud", "iclould", "icluod", "icould", "icload"],
};

export const getEmailValidation = (value) => {
  const email = String(value ?? "");
  if (!email) return { valid: false, message: "Este campo es obligatorio." };
  if (email.length > 50) return { valid: false, message: "El correo no puede tener más de 50 caracteres." };
  if (/\s/.test(email)) return { valid: false, message: "El correo no puede contener espacios." };

  const format = /^[A-Za-z0-9](?:[A-Za-z0-9._+-]*[A-Za-z0-9])?@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?\.[A-Za-z]{2,}$/;
  if (!format.test(email)) return { valid: false, message: "Ingresa un correo con el formato usuario@dominio.extensión." };

  const [localPart, domain] = email.toLowerCase().split("@");
  if (localPart.length > 64 || localPart.includes("..")) {
    return { valid: false, message: "El correo contiene un nombre de usuario inválido." };
  }

  const domainLabels = domain.split(".");
  if (domain.length > 253 || domainLabels.some((label) =>
    label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  )) {
    return { valid: false, message: "El dominio contiene una etiqueta inválida." };
  }

  const multiLabelSuffixes = [
    "co.uk", "org.uk", "ac.uk", "gov.uk", "com.au", "net.au", "org.au",
    "com.co", "net.co", "org.co", "edu.co", "gov.co", "com.mx", "com.br",
    "com.ar", "com.pe", "com.ve", "com.es", "com.fr", "com.de", "co.in", "co.nz",
  ];
  const suffix = multiLabelSuffixes.find((item) => domain === item || domain.endsWith(`.${item}`));
  const providerLabelIndex = suffix
    ? domainLabels.length - suffix.split(".").length - 1
    : domainLabels.length - 2;
  if (providerLabelIndex < 0) {
    return { valid: false, message: "El dominio está incompleto." };
  }
  const domainName = domainLabels[providerLabelIndex];

  const providerSuggestion = (providerDomain) => ({
    valid: false,
    message: `¿Quisiste decir ${providerDomain}?`,
    suggestion: providerDomain,
  });
  if (knownMisspelledDomains[domain]) {
    return providerSuggestion(knownMisspelledDomains[domain]);
  }

  for (const [providerName, aliases] of Object.entries(providerAliases)) {
    if (aliases.includes(domainName)) return providerSuggestion(providers[providerName]);
  }

  const tld = domainLabels[domainLabels.length - 1];
  for (const [providerName, providerDomain] of Object.entries(providers)) {
    const truncatedProvider =
      domainName.length < providerName.length &&
      providerName.startsWith(domainName) &&
      (
        domainName.length >= 2 ||
        (domainName.length === 1 && damerauLevenshteinDistance(tld, "com") <= 1)
      );
    if (truncatedProvider) return providerSuggestion(providerDomain);
    if (domainName === providerName && tld !== "com" && damerauLevenshteinDistance(tld, "com") <= 1) {
      return providerSuggestion(providerDomain);
    }
    if (domainName.endsWith(providerName)) continue;
    if (
      Math.abs(domainName.length - providerName.length) <= 1 &&
      damerauLevenshteinDistance(domainName, providerName) <= 2
    ) {
      return providerSuggestion(providerDomain);
    }
  }

  return { valid: true, message: "" };
};
