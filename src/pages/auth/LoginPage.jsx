import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { homeRouteForUser, ROUTES } from "../../constants/routes";
import { isDriver } from "../../constants/roles";

export default function LoginPage() {
  const { login, isAuthenticated, loading, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.body.className = "font-inter skin-default";
    document.body.removeAttribute("id");
  }, []);

  if (!loading && isAuthenticated) {
    return <Navigate to={homeRouteForUser(user)} replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const nextUser = await login(form);
      const from = location.state?.from?.pathname;
      const home = homeRouteForUser(nextUser);
      // Drivers always land on their run page; staff may return to deep links.
      const redirectTo =
        isDriver(nextUser) || !from || from === ROUTES.LOGIN ? home : from;
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.errors?.username?.[0] ||
        "Unable to sign in. Please check your credentials.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="loginwrapper">
      <div className="lg-inner-column">
        <div className="left-column relative z-[1]">
          <div className="max-w-[520px] pt-20 ltr:pl-20 rtl:pr-20">
            <a href="/">
              <img
                src="/assets/images/logo/logo.svg"
                alt="LAMZYA ODS"
                className="mb-10 dark_logo"
              />
              <img
                src="/assets/images/logo/logo-white.svg"
                alt="LAMZYA ODS"
                className="mb-10 white_logo"
              />
            </a>
            <h4>
              Unlock your Project
              <span className="text-slate-800 dark:text-slate-400 font-bold">
                {" "}
                performance
              </span>
            </h4>
          </div>
          <div className="absolute left-0 2xl:bottom-[-160px] bottom-[-130px] h-full w-full z-[-1]">
            <img
              src="/assets/images/auth/ils1.svg"
              alt=""
              className="h-full w-full object-contain"
            />
          </div>
        </div>

        <div className="right-column relative">
          <div className="inner-content h-full flex flex-col bg-white dark:bg-slate-800">
            <div className="auth-box h-full flex flex-col justify-center">
              <div className="mobile-logo text-center mb-6 lg:hidden block">
                <img
                  src="/assets/images/logo/logo.svg"
                  alt="LAMZYA ODS"
                  className="mb-10 dark_logo mx-auto"
                />
              </div>

              <div className="text-center 2xl:mb-10 mb-4">
                <h4 className="font-medium">Sign in</h4>
                <div className="text-slate-500 text-base">
                  Sign in to your account to start using LAMZYA ODS
                </div>
              </div>

              {error && (
                <div className="mb-4 rounded-md bg-danger-500/10 text-danger-500 px-4 py-3 text-sm">
                  {error}
                </div>
              )}

              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="fromGroup">
                  <label
                    className="block capitalize form-label"
                    htmlFor="username"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <input
                      id="username"
                      type="text"
                      name="username"
                      className="form-control py-2"
                      placeholder="Enter username"
                      value={form.username}
                      onChange={handleChange}
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>

                <div className="fromGroup">
                  <label
                    className="block capitalize form-label"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type="password"
                      name="password"
                      className="form-control py-2"
                      placeholder="Enter password"
                      value={form.password}
                      onChange={handleChange}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-dark btn-sm block w-full text-center"
                  disabled={submitting}
                >
                  {submitting ? "Signing in..." : "Sign in"}
                </button>
              </form>
            </div>

            <div className="auth-footer text-center">
              Copyright {new Date().getFullYear()}, LAMZYA ODS All Rights
              Reserved.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
