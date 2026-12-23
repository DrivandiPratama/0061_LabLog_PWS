function requireInput(body, fields) {
  const bad = message => { throw Object.assign(new Error(message), { status: 400 }); };
  if (!body || Array.isArray(body) || typeof body !== "object" ||
      Object.keys(body).some(key => !fields.includes(key))) bad("Kolom permintaan tidak sesuai.");
  const input = {};
  for (const key of fields) {
    const value = body[key];
    if (typeof value !== "string" || !value.trim() || value.includes("\0")) bad(key + " wajib diisi.");
    input[key] = key === "nama" || key === "email" ? value.trim() : value;
  }
  if (input.nama?.length > 100) bad("Nama maksimal 100 karakter.");
  if (input.email) {
    input.email = input.email.toLowerCase();
    if (input.email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) bad("Email tidak valid.");
  }
  if (input.password && ([...input.password].length < 8 || Buffer.byteLength(input.password) > 72)) {
    bad("Kata sandi minimal 8 karakter dan maksimal 72 byte.");
  }
  if (input.confirmPassword && input.password !== input.confirmPassword) bad("Konfirmasi kata sandi tidak cocok.");
  return input;
}
module.exports = requireInput;
