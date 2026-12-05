import { BrowserRouter, Routes, Route } from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import VerifyEmail from "./pages/VerifyEmail";

import DashboardContainer from "./pages/DashboardContainer";
import ResumeUpload from "./pages/ResumeUpload";
import ResumeBuilder from "./pages/ResumeBuilder";
import Practice from "./pages/Practice";
import Interview from "./pages/Interview";
import InterviewResult from "./pages/InterviewResult";
import ProfilePage from "./pages/ProfilePage";
import TestHistory from "./pages/TestHistory";
import Home from "./pages/Home";
import InterviewHistory from "./pages/InterviewHistory";


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-email" element={<VerifyEmail />} />

        <Route path="/" element={<Home />} />
        <Route path="/dashboard" element={<DashboardContainer />} />

        <Route path="/profile" element={<ProfilePage />} />

        <Route path="/resume" element={<ResumeUpload />} />
        <Route path="/resume-builder" element={<ResumeBuilder />} />
        <Route path="/practice" element={<Practice />} />
        <Route path="/practice-history" element={<TestHistory />} />


        <Route path="/interview" element={<Interview />} />
        <Route path="/interview/history" element={<InterviewHistory />} />
<Route path="/interview/result/:sessionId" element={<InterviewResult />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;