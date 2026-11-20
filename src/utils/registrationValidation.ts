/**
 * Centralized Client-Side Validation Rules for Guest & Admin Registration
 * Shared between Full Package (RegisterPage) and Visa Only (VisaRegistrationPage)
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates Indonesian Identity Card (KTP / NIK)
 * Must be exactly 16 numeric digits
 */
export function validateKtpNumber(ktp: string): ValidationResult {
  const clean = (ktp || "").trim();
  if (!clean) {
    return { isValid: false, error: "Nomor KTP (NIK) wajib diisi." };
  }
  if (!/^\d{16}$/.test(clean)) {
    return { isValid: false, error: "Nomor KTP (NIK) harus terdiri dari 16 digit angka." };
  }
  return { isValid: true };
}

/**
 * Validates Passport Number
 * Standard Indonesian / International passport: 1-2 letters + 6-8 digits (typically 7-9 alphanumeric characters)
 */
export function validatePassportNumber(passport: string): ValidationResult {
  const clean = (passport || "").trim().toUpperCase();
  if (!clean) {
    return { isValid: false, error: "Nomor paspor wajib diisi." };
  }
  if (!/^[A-Z0-9]{6,12}$/.test(clean)) {
    return { isValid: false, error: "Nomor paspor harus berupa kombinasi huruf dan angka (6-12 karakter)." };
  }
  return { isValid: true };
}

/**
 * Validates Passport Expiry Date
 * Must have at least 6 months validity from departure or application date
 */
export function validatePassportExpiry(expiryDateStr: string, referenceDateStr?: string): ValidationResult {
  if (!expiryDateStr) {
    return { isValid: false, error: "Tanggal kedaluwarsa paspor wajib diisi." };
  }
  const expiry = new Date(expiryDateStr);
  if (isNaN(expiry.getTime())) {
    return { isValid: false, error: "Format tanggal kedaluwarsa paspor tidak valid." };
  }

  const baseDate = referenceDateStr ? new Date(referenceDateStr) : new Date();
  const minValidDate = new Date(baseDate);
  minValidDate.setMonth(minValidDate.getMonth() + 6);

  if (expiry < minValidDate) {
    return {
      isValid: false,
      error: "Masa berlaku paspor minimal 6 bulan terhitung dari tanggal keberangkatan / pengajuan.",
    };
  }
  return { isValid: true };
}

/**
 * Validates Email Address format
 */
export function validateEmail(email: string): ValidationResult {
  const clean = (email || "").trim();
  if (!clean) {
    return { isValid: false, error: "Alamat email wajib diisi." };
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(clean)) {
    return { isValid: false, error: "Format alamat email tidak valid." };
  }
  return { isValid: true };
}

/**
 * Sanitizes and validates International / Indonesian WhatsApp Phone Number
 */
export function validatePhoneNumber(phone: string): ValidationResult {
  const clean = (phone || "").replace(/[^0-9+]/g, "");
  if (!clean) {
    return { isValid: false, error: "Nomor WhatsApp / HP wajib diisi." };
  }
  const digitsOnly = clean.replace(/\D/g, "");
  if (digitsOnly.length < 9 || digitsOnly.length > 15) {
    return { isValid: false, error: "Nomor telepon harus memiliki panjang 9 hingga 15 digit angka." };
  }
  return { isValid: true };
}

/**
 * Validates Passport and Identity Image Upload Files
 */
export function validateIdentityFile(file: File, maxSizeMB: number = 5): ValidationResult {
  if (!file) {
    return { isValid: false, error: "Berkas dokumen wajib diunggah." };
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg", "application/pdf"];
  if (!allowedTypes.includes(file.type.toLowerCase())) {
    return {
      isValid: false,
      error: "Format berkas tidak didukung. Harap unggah berkas berformat JPG, PNG, WEBP, atau PDF.",
    };
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      isValid: false,
      error: `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(1)} MB) melebihi batas maksimal ${maxSizeMB} MB.`,
    };
  }

  return { isValid: true };
}
