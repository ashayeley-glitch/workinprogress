import { BrowserRouter, Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import Optimizer from "./pages/Optimizer";
import "./App.css";

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex bg-navy text-white min-h-screen">
        <Sidebar />
        <div className="flex-1 p-6">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/optimizer" element={<Optimizer />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
