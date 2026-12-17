import api, { refreshAccessToken } from "@/lib/axios";

export async function registerAccount({
  fullname,
  username,
  email,
  password,
  confirmPassword,
}) {
  const response = await api.post(
    "/auth/register",
    { fullname, username, email, password, confirmPassword },
    { skipAuth: true, skipAuthRefresh: true },
  );
  return response.data;
}

export async function loginAccount({ username, password }) {
  const response = await api.post(
    "/auth/login",
    { username, password },
    { skipAuth: true, skipAuthRefresh: true },
  );
  return response.data;
}

export async function loginWithGoogleToken(idToken) {
  const response = await api.post(
    "/auth/google",
    { idToken },
    { skipAuth: true, skipAuthRefresh: true },
  );
  return response.data;
}

export async function refreshSessionToken() {
  return refreshAccessToken();
}

export async function logoutAccount() {
  const response = await api.post(
    "/auth/logout",
    null,
    { skipAuthRefresh: true },
  );
  return response.data;
}

export async function getCurrentUser() {
  const response = await api.get("/users/me");
  return response.data;
}

export async function requestForgotPasswordOtp({ username, email }) {
  const response = await api.post(
    "/auth/forgot-password/otp",
    { username, email },
    { skipAuth: true, skipAuthRefresh: true },
  );
  return response.data;
}

export async function verifyForgotPasswordOtp({ username, otp }) {
  const response = await api.post(
    "/auth/forgot-password/verify-otp",
    { username, otp },
    { skipAuth: true, skipAuthRefresh: true },
  );
  return response.data;
}

export async function resetForgotPassword({
  username,
  newPassword,
  confirmPassword,
}) {
  const response = await api.post(
    "/auth/forgot-password/reset",
    { username, newPassword, confirmPassword },
    { skipAuth: true, skipAuthRefresh: true },
  );
  return response.data;
}
