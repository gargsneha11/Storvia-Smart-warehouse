import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/api";
import Input from "../components/common/Input";
import Button from "../components/common/Button";
import AlertBanner from "../components/common/AlertBanner";
import BrandMark from "../components/layout/BrandMark";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!email.trim()) return setError("Email is required");
    if (!password) return setError("Password is required");

    setLoading(true);
    try {
      const { data } = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      if (!data.success || !data.user) {
        setError(data.message || "Unable to login");
        return;
      }

      localStorage.setItem("currentuser", JSON.stringify(data.user));
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Cannot connect to the server. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-bg-body px-4 py-8 sm:p-8">
      <div className="w-full max-w-[430px] bg-white px-6 py-8 sm:p-10 rounded-2xl border border-slate-200 shadow-[0_15px_40px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="flex items-center gap-2.5 mb-2">
            <BrandMark className="w-8 h-8" />
            <h1 className="text-3xl font-extrabold tracking-tight text-primary">
              Storvia
            </h1>
          </div>
          <div className="w-9 h-1 bg-accent rounded-full mb-5" />
          <h2 className="text-lg font-medium text-slate-500">
            LogIn to Your Account
          </h2>
        </div>

        <AlertBanner msg={error} type="error" onClose={() => setError("")} />

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Email"
            type="email"
            id="email"
            placeholder="Enter your email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            label="Password"
            type="password"
            id="password"
            placeholder="Enter your password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <Button
            type="submit"
            fullWidth
            loading={loading}
            className="mt-1"
          >
            {loading ? "Logging in..." : "LogIn"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="text-accent-hover font-semibold hover:underline">
            SignUp
          </Link>
        </p>
      </div>
    </main>
  );
}
