import { Link } from "react-router-dom";
import "./Sidebar.css";

export default function Sidebar() {
  return (
    <div className="sidebar">
      <h1>AI Resource Hub</h1>

      <nav className="sidebar-nav">
        <Link to="/">Dashboard</Link>
        <Link to="/optimizer">Optimizer</Link>
      </nav>
    </div>
  );
}
