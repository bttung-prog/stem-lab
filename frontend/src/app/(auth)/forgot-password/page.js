import ForgotPasswordForm from "@/components/ForgotPasswordForm";

export const metadata = {
  title: "Quên mật khẩu - STEM Lab",
  description: "Khôi phục mật khẩu tài khoản STEM Lab qua mã OTP email.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
