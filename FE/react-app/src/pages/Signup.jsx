import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signup } from "../services/api";
import Input from "../components/common/Input";
import Button from "../components/common/Button";
import AlertBanner from "../components/common/AlertBanner";
import BrandMark from "../components/layout/BrandMark";

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function validate() {
    if (!form.name.trim()) return "Name is required";
    if (form.name.trim().length < 2) return "Name must be at least 2 characters";
    if (!form.email.trim()) return "Email is required";
    if (form.password.length < 8) return "Password must be at least 8 characters";
    if (form.password !== form.confirmPassword) return "Passwords do not match";
    return null;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const validationError = validate();
    if (validationError) return setError(validationError);

    setLoading(true);
    try {
      const { data } = await signup({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      if (!data.success) {
        setError(data.message || "Signup failed");
        return;
      }

      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Could not connect to the server");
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
            Create Account
          </h2>
        </div>

        <AlertBanner msg={error} type="error" onClose={() => setError("")} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Name"
            type="text"
            id="name"
            name="name"
            placeholder="Enter your name"
            autoComplete="name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <Input
            label="Email"
            type="email"
            id="email"
            name="email"
            placeholder="Enter your email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            required
          />

          <Input
            label="Password"
            type="password"
            id="password"
            name="password"
            placeholder="Enter your password"
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
            required
          />

          <Input
            label="Confirm Password"
            type="password"
            id="confirmPassword"
            name="confirmPassword"
            placeholder="Enter your password again"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={handleChange}
            required
          />

          <Button
            type="submit"
            fullWidth
            loading={loading}
            className="mt-2"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="text-accent-hover font-semibold hover:underline">
            Login
          </Link>
        </p>
      </div>
    </main>
  );
}
