import { lazy, Suspense, useEffect } from "react";
import { Navigate, Routes, Route, useNavigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
  AUTH_SESSION_EXPIRED_EVENT,
  getValidAuthToken,
} from "./services/api";
import { toast } from "react-toastify";

const Home = lazy(() => import("./pages/Home"));
const Filiacao = lazy(() =>
  import("./pages/Filiacao").then((module) => ({
    default: module.Filiacao,
  })),
);
const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() =>
  import("./pages/Funcionario/Dashboard").then((module) => ({
    default: module.Dashboard,
  })),
);

function SessionExpiryHandler() {
  const navigate = useNavigate();

  useEffect(() => {
    const handleSessionExpired = () => {
      navigate("/login", { replace: true });
      toast.error("Sua sessão expirou. Entre novamente para continuar.");
    };

    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired);
    return () =>
      window.removeEventListener(
        AUTH_SESSION_EXPIRED_EVENT,
        handleSessionExpired,
      );
  }, [navigate]);

  return null;
}

function ProtectedDashboard() {
  return getValidAuthToken() ? <Dashboard /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <>
      <SessionExpiryHandler />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/filiacao" element={<Filiacao />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<ProtectedDashboard />} />
        </Routes>
      </Suspense>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
    </>
  );
}
