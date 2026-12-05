
import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { motion } from "framer-motion";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import {
  verifyEmailThunk,
  resendOTPThunk
} from "../redux/slices/authSlice";

const VerifyEmail = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();

  const email = searchParams.get("email") || "";

  const { loading } = useSelector((state) => state.auth);

  const [otp, setOtp] = useState("");
  const [resendTimer, setResendTimer] = useState(60);

  useEffect(() => {
    if (!email) {
      navigate("/register");
    }
  }, [email, navigate]);

  useEffect(() => {
    if (resendTimer <= 0) return;

    const timer = setTimeout(() => {
      setResendTimer((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [resendTimer]);

  const handleOTPChange = (e) => {
    const value = e.target.value
      .replace(/\D/g, "")
      .slice(0, 6);

    setOtp(value);
  };

  const handleVerify = async (e) => {
    e.preventDefault();

    if (otp.length !== 6) {
      toast.warning("Please enter the complete 6-digit OTP");
      return;
    }

    try {
      await dispatch(
        verifyEmailThunk({
          email,
          otp
        })
      ).unwrap();

      toast.success("Email verified successfully!");

      navigate("/profile");

    } catch (err) {
      toast.error(err || "Verification failed");
    }
  };

  const handleResend = async () => {
    try {
      const result = await dispatch(
        resendOTPThunk({ email })
      ).unwrap();

      setOtp("");
      setResendTimer(60);

      toast.success(result.message || "New OTP sent");

    } catch (err) {
      toast.error(err || "Unable to resend OTP");
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-tr from-[#f0f2f5] via-[#f5f0ff] to-[#f3e3d5] flex items-center justify-center p-5 relative overflow-hidden">

      <ToastContainer
        position="top-right"
        autoClose={2500}
        theme="light"
      />

      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-10%] left-[-5%] w-[400px] h-[400px] bg-indigo-200/30 rounded-full blur-[100px]"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-orange-200/30 rounded-full blur-[100px]"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-white/60 backdrop-blur-xl border border-white/70 rounded-[2rem] shadow-xl p-4 md:p-4 relative z-10"
      >

        <div className="text-center mb-8">

          <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-indigo-100 flex items-center justify-center text-3xl">
            ✉️
          </div>

          <span className="text-indigo-400 font-bold tracking-[0.2em] text-[10px] uppercase">
            ARYNEXA SECURITY
          </span>

          <h1 className="text-3xl font-bold text-slate-800 mt-3">
            Verify Your Email
          </h1>

          <p className="text-slate-500 text-sm mt-3 leading-relaxed">
            We've sent a 6-digit verification code to
          </p>

          <p className="text-indigo-600 font-semibold mt-1 break-all">
            {email}
          </p>

        </div>

        <form onSubmit={handleVerify}>

          <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 text-center">
            Enter Verification Code
          </label>

          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            onChange={handleOTPChange}
            placeholder="000000"
            className="w-full text-center text-2xl tracking-[0.6em] font-bold py-1 px-1 rounded-xl border-2 border-indigo-100 bg-indigo-50/70 text-indigo-700 focus:outline-none focus:border-indigo-400 transition-all"
          />

          <p className="text-xs text-slate-400 text-center mt-2">
            The code expires in 10 minutes.
          </p>

          <motion.button
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full bg-gradient-to-r from-[#818cf8] to-[#a78bfa] text-white font-bold py-2 rounded-xl mt-4 shadow-lg shadow-indigo-100 disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Verify Email"}
          </motion.button>

        </form>

        <div className="text-center mt-4">

          <p className="text-sm text-slate-500">
            Didn't receive the code?
          </p>

          <button
            type="button"
            onClick={handleResend}
            disabled={loading || resendTimer > 0}
            className="mt-2 text-indigo-600 font-bold text-sm hover:text-orange-500 transition-colors disabled:text-slate-400 disabled:cursor-not-allowed"
          >
            {resendTimer > 0
              ? `Resend OTP in ${resendTimer}s`
              : "Resend OTP"}
          </button>

        </div>

        {/* <div className="border-t border-indigo-100 mt-3 pt-3 text-center">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="text-slate-500 text-sm hover:text-indigo-600 transition-colors"
          >
            Back to Login
          </button>
        </div> */}

      </motion.div>
    </div>
  );
};

export default VerifyEmail;
