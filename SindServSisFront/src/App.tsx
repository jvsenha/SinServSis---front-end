import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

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

export default function App() {
  return (
    <>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/filiacao" element={<Filiacao />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </Suspense>
      <ToastContainer position="top-right" autoClose={3000} theme="colored" />
    </>
  );
}
