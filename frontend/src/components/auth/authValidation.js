export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,50}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const OTP_LENGTH = 8;
export const OTP_REGEX = /^\d{8}$/;

export function validateFullName(fullName) {
  const trimmed = fullName.trim();
  if (!trimmed) {
    return "Vui lòng nhập họ và tên.";
  }
  if (trimmed.length < 3 || trimmed.length > 100) {
    return "Họ và tên phải có từ 3 đến 100 ký tự.";
  }
  return null;
}

export function validateUsername(username) {
  const trimmed = username.trim();
  if (!trimmed) {
    return "Vui lòng nhập tên tài khoản.";
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return "Tên tài khoản dài 3–50 ký tự, chỉ gồm chữ cái không dấu, số và dấu gạch dưới (_).";
  }
  return null;
}

export function validateEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) {
    return "Vui lòng nhập email.";
  }
  if (!EMAIL_REGEX.test(normalized) || normalized.length > 255) {
    return "Địa chỉ email không hợp lệ.";
  }
  return null;
}

export function validatePassword(password, label = "mật khẩu") {
  if (!password) {
    return `Vui lòng nhập ${label}.`;
  }
  if (password.length < 6 || password.length > 100) {
    const capitalized = label.charAt(0).toUpperCase() + label.slice(1);
    return `${capitalized} phải có từ 6 đến 100 ký tự.`;
  }
  return null;
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) {
    return "Vui lòng nhập lại mật khẩu để xác nhận.";
  }
  if (password !== confirmPassword) {
    return "Mật khẩu xác nhận không khớp.";
  }
  return null;
}

export function validateOtp(otp) {
  const trimmed = otp.trim();
  if (!trimmed) {
    return "Vui lòng nhập mã OTP.";
  }
  if (!OTP_REGEX.test(trimmed)) {
    return `Mã OTP phải gồm đúng ${OTP_LENGTH} chữ số.`;
  }
  return null;
}
