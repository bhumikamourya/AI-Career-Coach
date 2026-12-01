import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { uploadResume } from "../services/api";

const ResumeUpload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0] || null;
    setResult(null);

    if (!selected) {
      setFile(null);
      return;
    }

    const validType = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ].includes(selected.type);

    if (!validType) {
      setFile(null);
      event.target.value = "";
      toast.error("Please select a PDF or DOCX resume.");
      return;
    }

    setFile(selected);
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!file) {
      toast.error("Please choose your resume first.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);

    setLoading(true);
    setResult(null);

    try {
      const response = await uploadResume(formData);
      setResult(response);

      toast.success("Resume uploaded and processed successfully.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Resume upload failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const extractedSkills = result?.extractedSkills || [];

  return (
    <div className="min-h-screen bg-gradient-to-tr from-[#f0f2f5] via-[#f5f0ff] to-[#f3e3d5] px-4 py-10">
      <ToastContainer
        position="top-right"
        autoClose={2500}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="light"
      />

      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white/60 backdrop-blur-xl border border-white/70 rounded-[2rem] shadow-xl p-6 sm:p-10"
        >
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-5 rounded-3xl bg-gradient-to-br from-[#9689ff] to-[#ffbe94] flex items-center justify-center text-4xl shadow-lg">
              📄
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-slate-700">
              Upload Your Resume
            </h1>

            <p className="text-slate-500 mt-3">
              Upload your PDF or DOCX resume so we can extract your skills,
              education, and projects.
            </p>
          </div>

          <form onSubmit={handleUpload} className="space-y-6">
            <label className="block border-2 border-dashed border-indigo-200 rounded-3xl p-8 text-center bg-white/50 hover:border-indigo-400 transition cursor-pointer">
              <input
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                className="hidden"
              />

              <span className="text-4xl block mb-3">⬆️</span>
              <span className="font-bold text-slate-700 block">
                {file ? file.name : "Choose your resume"}
              </span>
              <span className="text-sm text-slate-400 block mt-2">
                PDF or DOCX format
              </span>
            </label>

            <button
              type="submit"
              disabled={!file || loading}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#9689ff] to-[#ffbe94] text-white font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Uploading and processing..." : "Upload Resume"}
            </button>
          </form>

          {result && (
            <div className="mt-8 rounded-2xl bg-white/70 border border-indigo-100 p-5">
              <h2 className="text-lg font-bold text-slate-700">
                Resume processed successfully
              </h2>

              <p className="text-sm text-slate-500 mt-2">
                Your extracted resume information has been saved. You can
                review your updated roadmap on the dashboard.
              </p>

              {extractedSkills.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold text-slate-600 mb-2">
                    Extracted skills
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {extractedSkills.map((skill, index) => (
                      <span
                        key={`${skill}-${index}`}
                        className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-600 text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="mt-6 px-6 py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition"
              >
                Go to Dashboard
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="w-full mt-4 py-3 text-indigo-600 font-semibold hover:underline"
          >
            Back to Dashboard
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default ResumeUpload;
