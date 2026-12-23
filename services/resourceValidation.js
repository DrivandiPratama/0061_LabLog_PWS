function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 });
}

function positiveInteger(value, name) {
  if (!Number.isInteger(value) || value < 1 || value > 2147483647) {
    invalid(name + " harus berupa bilangan bulat positif hingga 2147483647.");
  }
  return value;
}

function parseId(value) {
  if (!/^[1-9]\d{0,9}$/.test(value)) invalid("ID tidak valid.");
  return positiveInteger(Number(value), "ID");
}

function cleanText(value, name, max, optional = false) {
  if (optional && value === null) return null;
  if (typeof value !== "string" || value.includes("\0")) invalid(name + " harus berupa teks.");
  const result = value.trim();
  if (!result && !optional) invalid(name + " wajib diisi.");
  if (result.length > max) invalid(name + " maksimal " + max + " karakter.");
  return result;
}

function parseField(name, rule, value) {
  if (rule.type === "integer") return positiveInteger(value, name);
  if (rule.type === "date") {
    if (typeof value !== "string" || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)
      || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
      invalid("Tanggal harus valid dengan format YYYY-MM-DD.");
    }
    return value;
  }
  const result = cleanText(value, name, rule.max, rule.optional);
  if (rule.type === "url") {
    if (!/^https?:\/\/[^\s/\\][^\s\\]*$/i.test(result) || !URL.canParse(result)) {
      invalid("lokasi_file harus berupa URL HTTP atau HTTPS.");
    }
    const url = new URL(result);
    if (url.username || url.password) {
      invalid("lokasi_file harus berupa URL HTTP atau HTTPS tanpa kredensial.");
    }
  }
  return result;
}

function parseBody(resource, body, creating) {
  if (!body || typeof body !== "object" || Array.isArray(body) || !Object.keys(body).length) {
    invalid("Isi setidaknya satu kolom dalam objek JSON.");
  }
  const rules = { ...resource.fields };
  if (creating && resource.parent) {
    rules[resource.parent.model.primaryKeyAttribute] = { type: "integer" };
  }
  if (Object.keys(body).some(name => !Object.hasOwn(rules, name))) {
    invalid("Terdapat kolom yang tidak diizinkan.");
  }
  const data = {};
  for (const [name, rule] of Object.entries(rules)) {
    if (Object.hasOwn(body, name)) data[name] = parseField(name, rule, body[name]);
    else if (creating && !rule.optional) invalid(name + " wajib diisi.");
  }
  return data;
}

function parseQuery(value, required) {
  if (value === undefined && !required) return null;
  return cleanText(value, "Kata kunci pencarian (q)", 100);
}

module.exports = { parseId, parseBody, parseQuery };
